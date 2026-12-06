#!/usr/bin/env python3
"""Set up the tangent-tonic-demo dev store from products.csv via `shopify store execute`.

Idempotent-ish: metafield definitions that exist are skipped, products are upserted by handle (productSet).
Run: python3 tools/shopify_setup.py [step ...]  steps: defs products publish collection pages menus discounts shipping theme
"""
import csv, json, os, subprocess, sys, tempfile
from collections import OrderedDict

STORE = "tangent-tonic-demo.myshopify.com"
THEME_ID = "gid://shopify/OnlineStoreTheme/190781489219"
CLI = "/private/tmp/claude-501/s/502935494231/scratchpad/shopcli/node_modules/.bin/shopify"
ENV = dict(os.environ, PATH="/Users/zay/.nvm/versions/node/v22.23.5/bin:" + os.environ["PATH"], CI="1")
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def gql(query, variables=None, mutate=False):
    args = [CLI, "store", "execute", "-s", STORE, "--no-input", "-j", "-q", query]
    tmp = None
    if variables is not None:
        tmp = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
        json.dump(variables, tmp)
        tmp.close()
        args += ["--variable-file", tmp.name]
    if mutate:
        args.append("--allow-mutations")
    out = subprocess.run(args, capture_output=True, text=True, env=ENV)
    if tmp:
        os.unlink(tmp.name)
    text = out.stdout
    start = text.find('\n{\n')
    body = text[start + 1:] if start >= 0 else text[text.find('{'):]
    try:
        data = json.loads(body)
    except Exception:
        sys.exit(f"bad output:\n{out.stdout[-2000:]}\n{out.stderr[-2000:]}")
    if data.get("errors"):
        print("GRAPHQL ERRORS:", json.dumps(data["errors"])[:1500])
    return data.get("data") or {}


NS = "tangent"
MF = OrderedDict([
    ("base", ("Base colour", "color")),
    ("deep", ("Deep colour", "color")),
    ("pop", ("Pop colour", "color")),
    ("on_surface", ("Text on base", "color")),
    ("display", ("Display colour", "color")),
    ("tint", ("Tint", "color")),
    ("button", ("Button colour", "color")),
    ("on_button", ("Button text", "color")),
    ("fruit", ("Fruit colour", "color")),
    ("fruit_2", ("Fruit colour 2", "color")),
    ("label_lines", ("Can label lines", "list.single_line_text_field")),
    ("botanicals", ("Botanicals", "single_line_text_field")),
    ("short_name", ("Short name", "single_line_text_field")),
    ("tasting_notes", ("Tasting notes", "multi_line_text_field")),
    ("short_line", ("Short line (cart add-ons)", "single_line_text_field")),
    ("ingredients", ("Ingredients", "multi_line_text_field")),
])


def step_defs():
    have = gql('{ metafieldDefinitions(first:50, ownerType:PRODUCT, namespace:"tangent"){ nodes { key } } }')
    have = {n["key"] for n in have["metafieldDefinitions"]["nodes"]}
    m = """mutation($d: MetafieldDefinitionInput!){ metafieldDefinitionCreate(definition:$d){
        createdDefinition { key } userErrors { field message code } } }"""
    for key, (name, typ) in MF.items():
        if key in have:
            continue
        r = gql(m, {"d": {"name": name, "namespace": NS, "key": key, "type": typ, "ownerType": "PRODUCT",
                          "access": {"storefront": "PUBLIC_READ"}}}, mutate=True)
        print("def", key, r["metafieldDefinitionCreate"]["userErrors"] or "ok")


def location_id():
    return gql('{ locations(first:1){ nodes { id name } } }')["locations"]["nodes"][0]["id"]


def read_products():
    rows = list(csv.DictReader(open(os.path.join(HERE, "products.csv"), encoding="utf-8")))
    prods = OrderedDict()
    for r in rows:
        h = r["Handle"]
        if h not in prods:
            prods[h] = {"head": r, "variants": [], "images": []}
        p = prods[h]
        if r["Option1 Value"]:
            p["variants"].append(r)
        if r["Image Src"]:
            p["images"].append((int(r["Image Position"] or 99), r["Image Src"], r["Image Alt Text"]))
    return prods


def step_products():
    loc = location_id()
    m = """mutation($input: ProductSetInput!){ productSet(synchronous:true, input:$input){
        product { id handle } userErrors { field message code } } }"""
    for h, p in read_products().items():
        r0 = p["head"]
        opt = r0["Option1 Name"] or "Title"
        values = [v["Option1 Value"] for v in p["variants"]]
        variants = []
        for v in p["variants"]:
            vi = {
                "optionValues": [{"optionName": opt, "name": v["Option1 Value"]}],
                "price": v["Variant Price"],
                "sku": v["Variant SKU"] or None,
                "inventoryPolicy": "CONTINUE" if v["Variant Inventory Policy"] == "continue" else "DENY",
                "taxable": v["Variant Taxable"].upper() != "FALSE",
                "inventoryItem": {"tracked": v["Variant Inventory Tracker"] == "shopify",
                                  "requiresShipping": v["Variant Requires Shipping"].upper() != "FALSE",
                                  **({"cost": v["Cost per item"]} if v.get("Cost per item") else {}),
                                  **({"measurement": {"weight": {"value": float(v["Variant Grams"]), "unit": "GRAMS"}}}
                                     if v["Variant Grams"] else {})},
            }
            if v["Variant Compare At Price"]:
                vi["compareAtPrice"] = v["Variant Compare At Price"]
            if v["Variant Inventory Tracker"] == "shopify" and v["Variant Inventory Qty"]:
                vi["inventoryQuantities"] = [{"locationId": loc, "name": "available",
                                              "quantity": int(v["Variant Inventory Qty"])}]
            variants.append(vi)
        mfs = []
        for key, (name, typ) in MF.items():
            col = f"{name} (product.metafields.tangent.{key})"
            val = r0.get(col, "")
            if val:
                if typ == "multi_line_text_field" or typ == "single_line_text_field":
                    val = val.strip()
                mfs.append({"namespace": NS, "key": key, "type": typ, "value": val})
        files = [{"originalSource": src, "alt": alt, "contentType": "IMAGE"}
                 for _, src, alt in sorted(p["images"])]
        inp = {
            "handle": h, "title": r0["Title"], "descriptionHtml": r0["Body (HTML)"], "vendor": r0["Vendor"],
            "productType": r0["Type"], "tags": [t.strip() for t in r0["Tags"].split(",") if t.strip()],
            "status": (r0["Status"] or "active").upper(),
            "seo": {"title": r0["SEO Title"] or None, "description": r0["SEO Description"] or None},
            "productOptions": [{"name": opt, "values": [{"name": x} for x in values]}],
            "variants": variants, "metafields": mfs, "files": files,
        }
        if h == "mystery-box":  # sold only as a reward: in Online Store so the cart can add it, hidden from search
            inp["metafields"].append({"namespace": "seo", "key": "hidden", "type": "number_integer", "value": "1"})
        existing = gql('query($h:String!){ productByHandle(handle:$h){ id } }', {"h": h}).get("productByHandle")
        if existing:
            inp["id"] = existing["id"]
            inp.pop("files")  # don't duplicate media on re-runs
        r = gql(m, {"input": inp}, mutate=True)
        res = r.get("productSet") or {}
        print("product", h, res.get("userErrors") or (res.get("product") or {}).get("id"))


def step_publish():
    pubs = gql('{ publications(first:20){ nodes { id name } } }')["publications"]["nodes"]
    online = [p["id"] for p in pubs if p["name"] in ("Online Store",)]
    print("publications", [p["name"] for p in pubs])
    ids = gql('{ products(first:50){ nodes { id handle } } }')["products"]["nodes"]
    m = """mutation($id:ID!, $input:[PublicationInput!]!){ publishablePublish(id:$id, input:$input){
        userErrors { field message } } }"""
    for p in ids:
        r = gql(m, {"id": p["id"], "input": [{"publicationId": x} for x in online]}, mutate=True)
        print("publish", p["handle"], r["publishablePublish"]["userErrors"] or "ok")


def step_pages():
    have = {p["handle"] for p in gql('{ pages(first:50){ nodes { handle } } }')["pages"]["nodes"]}
    m = """mutation($page: PageCreateInput!){ pageCreate(page:$page){ page { id handle } userErrors { field message } } }"""
    pages = [
        ("build-a-box", "Build a box", "build-a-box", ""),
        ("ingredients", "Ingredients", "ingredients", ""),
        ("stores", "Find a store", "stores", ""),
        ("faq", "FAQ", "faq", ""),
    ]
    for handle, title, suffix, body in pages:
        if handle in have:
            continue
        page = {"title": title, "handle": handle, "body": body, "isPublished": True}
        if suffix:
            page["templateSuffix"] = suffix
        r = gql(m, {"page": page}, mutate=True)
        print("page", handle, r["pageCreate"]["userErrors"] or "ok")


def step_menus():
    menus = {m["handle"]: m for m in gql('{ menus(first:20){ nodes { id handle title } } }')["menus"]["nodes"]}
    prods = {p["handle"]: p["id"] for p in gql('{ products(first:50){ nodes { id handle } } }')["products"]["nodes"]}
    pages = {p["handle"]: p["id"] for p in gql('{ pages(first:50){ nodes { id handle } } }')["pages"]["nodes"]}
    all_coll = gql('{ collections(first:50){ nodes { id handle } } }')["collections"]["nodes"]

    def http(title, url):
        return {"title": title, "type": "HTTP", "url": url}

    pg = lambda t, h: {"title": t, "type": "PAGE", "resourceId": pages[h]}
    pr = lambda t, h: {"title": t, "type": "PRODUCT", "resourceId": prods[h]}
    flav = [c["id"] for c in all_coll if c["handle"] == "flavours"]
    shop = {"title": "Shop", "type": "COLLECTION", "resourceId": flav[0]} if flav else http("Shop", "/collections/all")
    main = [shop, pg("Build a box", "build-a-box"), pg("Ingredients", "ingredients"), pg("Find a store", "stores"),
            pg("FAQ", "faq")]
    fshop = [dict(shop, title="All flavours"), pr("Blood Orange Yuzu", "blood-orange-yuzu"), pr("Variety pack", "variety"),
             pg("Build a box", "build-a-box"), http("Subscribe & save", "/pages/faq#subscribe")]
    flearn = [pg("Ingredients", "ingredients"), pg("Find a store", "stores"), http("Wholesale", "/pages/faq#wholesale"),
              pg("FAQ", "faq")]
    fhelp = [http("Shipping", "/pages/faq#shipping"), http("Returns", "/pages/faq#returns"),
             http("Email us", "mailto:hello@tangenttonic.example")]
    upd = """mutation($id:ID!, $title:String!, $items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id, title:$title, items:$items){
        menu { handle } userErrors { field message } } }"""
    cre = """mutation($title:String!, $handle:String!, $items:[MenuItemCreateInput!]!){ menuCreate(title:$title, handle:$handle, items:$items){
        menu { handle } userErrors { field message } } }"""
    for handle, title, items in (("main-menu", "Main menu", main), ("footer-shop", "Shop", fshop),
                                 ("footer-learn", "Learn", flearn), ("footer", "Help", fhelp)):
        if handle in menus:
            r = gql(upd, {"id": menus[handle]["id"], "title": title, "items": items}, mutate=True)
            print("menu", handle, r["menuUpdate"]["userErrors"] or "updated")
        else:
            r = gql(cre, {"title": title, "handle": handle, "items": items}, mutate=True)
            print("menu", handle, r["menuCreate"]["userErrors"] or "created")


def pid(handle):
    return gql('query($h:String!){ productByHandle(handle:$h){ id } }', {"h": handle})["productByHandle"]["id"]


def rewards_collection():
    """Smart collection of what counts toward the reward tiers (tonic + bundles; not the glass or the box)."""
    have = {c["handle"]: c["id"] for c in gql('{ collections(first:50){ nodes { id handle } } }')["collections"]["nodes"]}
    if "rewards-eligible" in have:
        return have["rewards-eligible"]
    r = gql("""mutation($c: CollectionInput!){ collectionCreate(input:$c){ collection { id } userErrors { field message } } }""",
            {"c": {"title": "Counts toward rewards", "handle": "rewards-eligible",
                   "descriptionHtml": "<p>Tonic and bundles: what counts toward the free glass. Not published; used by the discounts.</p>",
                   "ruleSet": {"appliedDisjunctively": True, "rules": [
                       {"column": "TYPE", "relation": "EQUALS", "condition": "Sparkling tonic"},
                       {"column": "TYPE", "relation": "EQUALS", "condition": "Bundle"}]}}}, mutate=True)
    return r["collectionCreate"]["collection"]["id"]


def step_discounts():
    have = {n["discount"]["title"] for n in
            gql('{ discountNodes(first:50){ nodes { discount { ... on DiscountAutomaticBasic { title } ... on DiscountCodeBasic { title } ... on DiscountAutomaticBxgy { title } } } } }')
            ["discountNodes"]["nodes"] if n.get("discount")}
    glass, mystery = pid("can-glass"), pid("mystery-box")
    start = "2026-12-01T00:00:00Z"
    stack = {"orderDiscounts": True, "productDiscounts": True, "shippingDiscounts": True}
    auto = """mutation($d: DiscountAutomaticBasicInput!){ discountAutomaticBasicCreate(automaticBasicDiscount:$d){
        automaticDiscountNode { id } userErrors { field message } } }"""
    bxgy = """mutation($d: DiscountAutomaticBxgyInput!){ discountAutomaticBxgyCreate(automaticBxgyDiscount:$d){
        automaticDiscountNode { id } userErrors { field message } } }"""
    code = """mutation($d: DiscountCodeBasicInput!){ discountCodeBasicCreate(basicCodeDiscount:$d){
        codeDiscountNode { id } userErrors { field message } } }"""
    # Gift tiers are Buy X Get Y: an "amount off products" discount measures its minimum against the discounted
    # product alone (a $14 glass never reaches $65), so the threshold has to sit on what the customer buys.
    elig = rewards_collection()

    def gift(title, at, product):
        return {"title": title, "startsAt": start, "combinesWith": stack, "usesPerOrderLimit": "1",
                "customerBuys": {"value": {"amount": at}, "items": {"collections": {"add": [elig]}}},
                "customerGets": {"value": {"discountOnQuantity": {"quantity": "1", "effect": {"percentage": 1.0}}},
                                 "items": {"products": {"productsToAdd": [product]}}}}
    jobs = [
        # Rewards bar tier 2: the can glass free at $65 (the theme adds/removes the _gift line itself)
        ("Free can glass over $65", bxgy, gift("Free can glass over $65", "65.00", glass)),
        # Tier 3: the mystery box (priced $0, hidden; the discount keeps checkout honest if it is ever priced)
        ("Free mystery box over $80", bxgy, gift("Free mystery box over $80", "80.00", mystery)),
        # Tier 4: 10% off the order at $95
        ("10% off orders over $95", auto, {
            "title": "10% off orders over $95", "startsAt": start,
            "combinesWith": {"orderDiscounts": False, "productDiscounts": True, "shippingDiscounts": True},
            "minimumRequirement": {"subtotal": {"greaterThanOrEqualToSubtotal": "95.00"}},
            "customerGets": {"value": {"percentage": 0.10}, "items": {"all": True}}}),
        # First-order code the cart applies during the 15-minute hold
        ("HELLO10", code, {
            "title": "HELLO10 first order 10%", "code": "HELLO10", "startsAt": start, "appliesOncePerCustomer": True,
            "combinesWith": {"orderDiscounts": False, "productDiscounts": True, "shippingDiscounts": True},
            "context": {"all": "ALL"},
            "customerGets": {"value": {"percentage": 0.10}, "items": {"all": True}}}),
    ]
    keys = {id(auto): "discountAutomaticBasicCreate", id(bxgy): "discountAutomaticBxgyCreate", id(code): "discountCodeBasicCreate"}
    for title, m, d in jobs:
        if d["title"] in have:
            print("discount", title, "exists")
            continue
        r = gql(m, {"d": d}, mutate=True)
        print("discount", title, (r.get(keys[id(m)]) or {}).get("userErrors") or "ok")


def step_collection():
    have = {c["handle"] for c in gql('{ collections(first:50){ nodes { handle } } }')["collections"]["nodes"]}
    if "flavours" in have:
        print("collection flavours exists"); return
    ids = [pid(h) for h in ("blood-orange-yuzu", "grapefruit-rosemary", "lime-ginger", "cherry-cola-bitters")]
    r = gql("""mutation($c: CollectionInput!){ collectionCreate(input:$c){ collection { id handle } userErrors { field message } } }""",
            {"c": {"title": "The flavours", "handle": "flavours", "sortOrder": "MANUAL", "products": ids,
                   "descriptionHtml": "<p>Four sparkling adaptogenic tonics. 25 calories, 3 g sugar.</p>"}}, mutate=True)
    res = r["collectionCreate"]; print("collection", res["userErrors"] or res["collection"])
    if res["collection"]:
        pubs = [p["id"] for p in gql('{ publications(first:20){ nodes { id name } } }')["publications"]["nodes"] if p["name"] == "Online Store"]
        r = gql("""mutation($id:ID!, $input:[PublicationInput!]!){ publishablePublish(id:$id, input:$input){ userErrors { field message } } }""",
                {"id": res["collection"]["id"], "input": [{"publicationId": x} for x in pubs]}, mutate=True)
        print("collection publish", r["publishablePublish"]["userErrors"] or "ok")


def step_shipping():
    """Free shipping at $45 to match the theme's free_shipping_threshold: a new rate in the default profile's zones."""
    q = """{ deliveryProfiles(first:5){ nodes { id default profileLocationGroups { locationGroup { id }
        locationGroupZones(first:20){ nodes { zone { id name } methodDefinitions(first:20){ nodes { id name } } } } } } } }"""
    prof = [p for p in gql(q)["deliveryProfiles"]["nodes"] if p["default"]][0]
    groups = []
    for g in prof["profileLocationGroups"]:
        zones = []
        for z in g["locationGroupZones"]["nodes"]:
            if any(m["name"] == "Free shipping" for m in z["methodDefinitions"]["nodes"]):
                print("shipping", z["zone"]["name"], "has Free shipping"); continue
            zones.append({"id": z["zone"]["id"], "methodDefinitionsToCreate": [{
                "name": "Free shipping", "description": "Orders of $45 or more", "active": True,
                "rateDefinition": {"price": {"amount": "0.00", "currencyCode": "USD"}},
                "priceConditionsToCreate": [{"operator": "GREATER_THAN_OR_EQUAL_TO",
                                             "criteria": {"amount": "45.00", "currencyCode": "USD"}}]}]})
        if zones:
            groups.append({"id": g["locationGroup"]["id"], "zonesToUpdate": zones})
    if not groups:
        return
    r = gql("""mutation($id:ID!, $p: DeliveryProfileInput!){ deliveryProfileUpdate(id:$id, profile:$p){
        profile { id } userErrors { field message } } }""", {"id": prof["id"], "p": {"locationGroupsToUpdate": groups}}, mutate=True)
    print("shipping", r.get("deliveryProfileUpdate"))


def step_theme():
    r = gql("""mutation($id:ID!){ themePublish(id:$id){ theme { id name role } userErrors { field message } } }""",
            {"id": THEME_ID}, mutate=True)
    print("theme", r["themePublish"])


STEPS = OrderedDict([("defs", step_defs), ("products", step_products), ("publish", step_publish),
                     ("collection", step_collection), ("pages", step_pages), ("menus", step_menus),
                     ("discounts", step_discounts), ("shipping", step_shipping), ("theme", step_theme)])

if __name__ == "__main__":
    for s in (sys.argv[1:] or [k for k in STEPS if k != "theme"]):
        print(f"== {s}")
        STEPS[s]()
