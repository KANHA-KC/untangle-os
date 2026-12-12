import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectLocalCurrency, formatMoney } from "./currency.ts";

describe("detectLocalCurrency", () => {
  it("detects currency from IANA time zone", () => {
    assert.equal(detectLocalCurrency("Asia/Kolkata", ["en-US"]), "INR");
    assert.equal(detectLocalCurrency("Europe/London", ["en-US"]), "GBP");
    assert.equal(detectLocalCurrency("Europe/Berlin", ["en-US"]), "EUR");
    assert.equal(detectLocalCurrency("Asia/Tokyo", ["en-US"]), "JPY");
    assert.equal(detectLocalCurrency("Australia/Sydney", ["en-US"]), "AUD");
    assert.equal(detectLocalCurrency("America/Toronto", ["en-US"]), "CAD");
  });

  it("falls back to browser locale region when time zone is unmapped", () => {
    assert.equal(detectLocalCurrency("UTC", ["en-IN"]), "INR");
    assert.equal(detectLocalCurrency("UTC", ["en-GB"]), "GBP");
    assert.equal(detectLocalCurrency("UTC", ["fr-FR"]), "EUR");
    assert.equal(detectLocalCurrency("UTC", ["pt-BR"]), "BRL");
  });

  it("falls back to USD when neither time zone nor locale matches", () => {
    assert.equal(detectLocalCurrency("UTC", ["en"]), "USD");
    assert.equal(detectLocalCurrency("", []), "USD");
  });

  it("formats whole-number amounts cleanly across currencies", () => {
    assert.equal(formatMoney(142, "USD", { wholeNumbers: true }), "$142");
    assert.equal(formatMoney(3550, "INR", { wholeNumbers: true }), "₹3,550");
    assert.equal(formatMoney(130, "EUR", { wholeNumbers: true }), "€130");
  });
});
