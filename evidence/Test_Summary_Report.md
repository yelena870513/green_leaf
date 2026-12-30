# Test Summary Report — GreenLeaf Checkout Overhaul

**Prepared by:** QA Lead  
**Audience:** Product Owner and Release Committee  
**Release recommendation:** **No-Go**

## Executive Summary

The automated guest checkout test passed in Chromium without a promo code, and a database check confirmed that the order was saved. Two critical defects remain open. On the tested mobile layout, **Apply Promo** covers **Submit Order**, preventing shoppers from placing an order. When shoppers enter the expired `EXPIRED20` promo code, the checkout service returns a server error instead of explaining that the code has expired.

QA recommends holding the release until both defects are fixed and retested successfully.

## Scope and Test Results

The sprint’s QA work covered test planning, defect investigation, Playwright automation, SQL validation, and traceability between the guest checkout story and the code change. The test plan included guest checkout, required fields, invalid email, and empty-cart behavior. The available execution evidence confirms the automated guest checkout and database check. The portfolio also shows a pull request reference linked to the guest checkout story **GL-101** in the lab.

- **Playwright:** One guest checkout test passed in Chromium without applying a promo code. The lab report also flagged starter `TODO` comments, so completion of the final script remains to be verified separately from the passing run.
- **Database validation:** The latest order for `capstone.guest@example.test` was saved with status `placed`, a total of `7.99`, and no promo code applied.

## Critical Defect Register

| Ticket | Severity | Observed behavior and shopper impact | Expected behavior |
|---|---|---|---|
| **GL-B01 — Mobile checkout buttons overlap** | Critical | At the tested screen width of **375 px**, **Apply Promo** overlaps **Submit Order** and prevents the shopper from placing an order. The Phase 1 finding identifies the affected layout as widths below **768 px**. | Both buttons are visible and independently tappable. Shoppers can submit an order without interacting with the promo controls. |
| **GL-B02 — Expired promo code causes a server error** | Critical | Submitting `EXPIRED20` to the recorded promo validation endpoint returned **HTTP 500 Internal Server Error**. Shoppers receive a server error when they should receive an explanation that the code has expired. | Reject the code with **HTTP 400 Bad Request** and a clear expiration message. Shoppers can continue checkout without the discount. |

## Release Recommendation

**No-Go for production.** The passing guest checkout test confirms that shoppers can place a standard order under the tested conditions. Before approving the release, QA must verify that shoppers can tap both checkout buttons independently on mobile and can continue checkout after an expired promo code is rejected. Then QA should rerun the automated guest checkout and confirm that the new order is saved in the database.

## Technical Appendix — Reproduction and Evidence

### GL-B01 — Mobile checkout buttons overlap

1. Open the GreenLeaf Grocers catalog in a mobile browser session with a **375 px** viewport.
2. Add a product to the cart, open the cart, and select **Proceed to Checkout**.
3. Scroll to the promo and order submission controls, then attempt to tap **Submit Order**.

**Evidence:** The mobile viewport screenshot was captured in the lab VM as a BrowserStack substitute.

### GL-B02 — Expired promo code causes a server error

1. In an API client, send a `POST` request to `/api/promo/validate` on the GreenLeaf lab server.
2. Set `Content-Type` to `application/json` and send `{"code":"EXPIRED20"}`.
3. Inspect the response. Phase 1 recorded **HTTP 500 Internal Server Error**. The expected response is **HTTP 400 Bad Request** with a message that the promo code has expired.

**Evidence:** Phase 1 documents `POST /api/promo/validate`. 
