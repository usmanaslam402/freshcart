# freshcart

A small storefront for a local grocery marketplace, where one cart can hold items from several independent shops. Browse by category or search, add items, apply a coupon and check out.

## How the cart works

Each shop in the cart is treated as its own delivery. A shop charges a $4.99 delivery fee unless its part of the order is $35 or more, and each shop has a $15 minimum, so the cart shows what is still missing for a shop that falls short. Checkout is blocked until every shop meets its minimum.

Two coupons are built in: `WELCOME10` takes 10% off the subtotal, and `FRESH5` takes $5 off orders of $25 or more. Stock is checked when an item is added and reduced at checkout.

Money is stored in whole cents everywhere, so totals never pick up floating-point errors.

## Run it

```
npm test
python3 -m http.server 8000
```

Open `http://localhost:8000`. The product list in `src/products.js` is sample data for made-up shops. A real deployment would load it from a database and keep the cart on a server.

## License

MIT
