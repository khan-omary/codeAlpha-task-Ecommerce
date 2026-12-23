const $ = (s) => document.querySelector(s);
const view = $("#view");
const demo = new URLSearchParams(location.search).has("demo");
const samples = [
  "Studio Headphones",
  "Active Watch",
  "Street Runner",
  "Daypack",
  "Classic Watch",
  "Sport Shades",
  "Red Runner",
].map((name, i) => ({
  id: i + 1,
  name,
  price: [3500, 4100, 2850, 1800, 2350, 850, 3900][i],
  image_path: "assets/" + (i === 6 ? "hero" : i + 1) + ".jpg",
  stock: 10,
  description: "Sample product for the storefront preview.",
}));
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
const session = sessionStorage;
let user = demo ? null : JSON.parse(session.getItem("user") || "null");
let saved = JSON.parse(localStorage.getItem("favorites") || "[]");
let slide = 0,
  version = 0,
  timer,
  busy = false,
  quantity = 0,
  previewCart = [];
const icon = (path) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  path +
  '"/></svg>';
const heart = icon("M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z");
const bag = icon("M4 7H20L21 21H3ZM8 9V6A4 4 0 0 1 16 6V9");
const person = icon("M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21A8 8 0 0 1 20 21");
const route = () => location.hash.slice(1).split("/")[0] || "shop";
const pic = (p) => {
  const src = demo
    ? p.image_path
    : /^\/uploads\/products\/[a-z0-9-]+\.webp$/i.test(p.image_path)
      ? new URL(p.image_path, API).href
      : "assets/empty.svg";
  return `<img src="${esc(src)}" alt="${esc(p.name)}">`;
};
document.addEventListener(
  "error",
  (e) => {
    if (e.target.tagName === "IMG" && !e.target.src.endsWith("empty.svg"))
      e.target.src = "assets/empty.svg";
  },
  true,
);
function notify(s) {
  clearTimeout(timer);
  $("#notice").textContent = s;
  timer = setTimeout(() => ($("#notice").textContent = ""), 4200);
}
function logout() {
  session.removeItem("token");
  session.removeItem("user");
  user = null;
  quantity = 0;
}
async function api(path, method = "GET", body, headers = {}) {
  if (demo) throw Error("Open the live store to use this feature.");
  const token = session.getItem("token");
  if (token) headers.Authorization = "Bearer " + token;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const r = await fetch(API + path, {
    method,
    headers,
    body,
    signal: AbortSignal.timeout(16000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && token) {
      logout();
      location.hash = "login";
    }
    const err = new Error(data.message || "Request failed (" + r.status + ")");
    err.status = r.status;
    throw err;
  }
  return data;
}
function nav() {
  const links = { shop: "Shop", saved: "Saved" };
  if (user) links.orders = "Orders";
  if (user?.role === "admin") {
    links.inventory = "Products";
    links.admin = "Manage orders";
  }
  $("#links").innerHTML = Object.entries(links)
    .map(
      ([k, v]) =>
        `<a class="${route() === k ? "active" : ""}" href="#${k}">${v}</a>`,
    )
    .join("");
  $("#tools").innerHTML =
    `<a aria-label="Account" href="${demo ? "index.html" : user ? "#account" : "#login"}">${person}<span>${demo ? "Live store" : user ? esc(user.name || "Account") : "Sign in"}</span></a><a aria-label="Shopping bag" href="#cart" class="btn">${bag} <span>Bag</span> ${quantity}</a>`;
}
const banners = [
  ["hero", "#bb001f", "Everyday collection", "Made to<br>move."],
  ["3", "#613310", "Footwear", "Street<br>essentials."],
  ["4", "#232d40", "Accessories", "Pack<br>light."],
];
function hero() {
  const [img, color, label, title] = banners[slide];
  return `<section class="hero" style="--pic:url(assets/${img}.jpg);--tone:${color}"><div><small>${label}</small><h1>${title}</h1><button class="btn" data-act="browse">Shop collection →</button></div><div class="controls"><small>0${slide + 1} / 03</small><button aria-label="Previous slide" data-act="prev">←</button><button aria-label="Next slide" data-act="next">→</button></div></section>`;
}
async function products() {
  if (demo) return samples;
  const data = await api("/products");
  return data.products ?? data;
}
async function product(id) {
  if (demo) return samples.find((p) => p.id === id);
  const data = await api("/products/" + id);
  return data.product ?? data;
}
function catalog(items) {
  function filter() {
    const term = $("#query").value.trim().toLowerCase();
    const list = items.filter(
      (p) =>
        (route() !== "saved" || saved.includes(+p.id)) &&
        p.name.toLowerCase().includes(term),
    );
    const sort = $("#sort").value;
    if (sort !== "default")
      list.sort((a, b) =>
        sort === "low" ? a.price - b.price : b.price - a.price,
      );
    $("#grid").innerHTML =
      list
        .map(
          (p) =>
            `<article class="card"><a href="#product/${+p.id}">${pic(p)}<h3>${esc(p.name)}</h3><p>${money(p.price)} ${p.stock < 1 ? " · Sold out" : ""}</p></a><button class="round" aria-label="Save ${esc(p.name)}" aria-pressed="${saved.includes(+p.id)}" data-act="save" data-id="${+p.id}">${heart}</button></article>`,
        )
        .join("") || "<p>No products here yet.</p>";
  }
  $("#query").oninput = filter;
  $("#sort").onchange = filter;
  filter();
}
async function cart() {
  if (!demo) return api("/cart");
  const items = previewCart.map((x) => {
    const p = samples[x.product_id - 1];
    return { ...p, ...x, subtotal: p.price * x.quantity };
  });
  return {
    items,
    summary: {
      totalAmount: items.reduce((n, p) => n + p.subtotal, 0),
      totalQuantity: items.reduce((n, p) => n + p.quantity, 0),
    },
  };
}
async function setItem(id, n) {
  if (demo) {
    previewCart = previewCart.filter((p) => p.product_id !== id);
    if (n) previewCart.push({ product_id: id, quantity: n });
  } else
    await api(
      "/cart/items/" + id,
      n ? "PUT" : "DELETE",
      n ? { quantity: n } : undefined,
    );
  session.removeItem("checkout-" + user?.id);
  quantity = (await cart()).summary.totalQuantity;
  nav();
}
const button = (act, title, id = 0, css = "light") =>
  `<button type="button" class="${css}" data-act="${act}" data-id="${id}">${title}</button>`;
const accountForm = (register) =>
  `<form id="${register ? "register" : "login"}"><h2>${register ? "Create account" : "Sign in"}</h2>${register ? '<label>Name<input name="name" required maxlength="100"></label>' : ""}<label>Email<input type="email" name="email" autocomplete="email" required></label><label>Password<input type="password" name="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="${register ? 8 : 1}" required></label><button>${register ? "Register" : "Sign in"}</button><a href="#${register ? "login" : "register"}">${register ? "Already registered? Sign in" : "Create a new account →"}</a></form>`;
function basket({ items, summary }) {
  quantity = summary.totalQuantity;
  nav();
  return (
    "<h1>Shopping bag</h1>" +
    (items.length
      ? items
          .map(
            (p) =>
              `<div class="line">${pic(p)}<strong><a href="#product/${+p.product_id}">${esc(p.name)}</a><p class="muted">${money(p.price)} each</p></strong>${button("minus", "−", p.product_id)}${+p.quantity}${button("plus", "+", p.product_id)}<b>${money(p.subtotal)}</b>${button("remove", "Remove", p.product_id)}</div>`,
          )
          .join("") +
        `<div class="row"><h2>Total ${money(summary.totalAmount)}</h2>${button("clear", "Clear bag")}${demo ? '<a class="btn" href="index.html">Open live store</a>' : button("checkout", "Place order →", 0, "")}</div>`
      : '<a href="#shop">Your bag is empty. Browse products →</a>')
  );
}
function editor(p = {}) {
  return `<form id="editor" data-id="${+p.id || 0}"><h2>${p.id ? "Edit" : "New"} product</h2><label>Name<input required name="name" maxlength="150" value="${esc(p.name)}"></label><label>Price (${currency})<input required name="price" type="number" min="0.01" step=".01" value="${esc(p.price)}"></label><label>Stock<input required name="stock" type="number" min="0" value="${esc(p.stock)}"></label><label>Description<textarea name="description">${esc(p.description)}</textarea></label><button>Save product</button></form>${p.id ? `<form id="photo" data-id="${+p.id}">${pic(p)}<label>Product photo · up to 5 MB<input required name="image" type="file" accept="image/jpeg,image/png,image/webp"></label><button>Upload image</button>${p.image_path ? button("unphoto", "Remove image", +p.id) : ""}</form>` : ""}`;
}

async function page(r, id) {
  if (r === "shop" || r === "saved") {
    const items = await products();
    return [
      `${r === "shop" ? hero() : ""}<div id="collection" class="row"><h2 style="margin-right:auto">${r === "shop" ? "Shop all" : "Saved items"}</h2><input type="search" id="query" placeholder="Search products" aria-label="Search products"><select id="sort" aria-label="Sort"><option value="default">Sort by</option><option value="low">Price ↑</option><option value="high">Price ↓</option></select></div><div class="grid" id="grid"></div>`,
      () => catalog(items),
    ];
  }
  if (r === "product") {
    const p = await product(id);
    return `<a href="#shop">← Back to shop</a><div class="split">${pic(p)}<div><h1>${esc(p.name)}</h1><h2>${money(p.price)}</h2><p>${esc(p.description)}</p><p>${+p.stock} in stock</p>${p.stock > 0 ? button("add", "Add to bag", id, "") : "Sold out"}</div></div>`;
  }
  if (demo && r === "cart") return basket(await cart());
  if (demo) return '<a href="index.html">Open live store</a>';
  if (!user || r === "login" || r === "register")
    return accountForm(r === "register");
  if (r === "account")
    return `<div class="panel"><h2>${esc(user.email)}</h2><a href="#orders">My orders →</a>${button("logout", "Sign out")}</div>`;
  if (r === "cart") return basket(await cart());
  const admin = user.role === "admin";
  if (["admin", "inventory", "edit", "manage"].includes(r) && !admin)
    return "Admin access required.";
  if (r === "inventory")
    return (
      '<div class="row"><h1>Products</h1><a class="btn" href="#edit">New product +</a></div>' +
      (await products())
        .map(
          (p) =>
            `<div class="line">${pic(p)}<strong>${esc(p.name)}</strong>${money(p.price)} · ${+p.stock} left<a href="#edit/${+p.id}">Edit</a>${button("delete", "Delete", +p.id)}</div>`,
        )
        .join("")
    );
  if (r === "edit") return editor(id ? await product(id) : {});
  if (r === "orders" || r === "admin") {
    const all = r === "admin",
      n = id || 1,
      status = location.hash.split("/")[2] || "";
    const data = await api(
      all
        ? "/admin/orders?page=" +
            n +
            (status ? "&status=" + encodeURIComponent(status) : "")
        : "/orders/my-orders",
    );
    return (
      "<h1>" +
      (all ? "Manage orders" : "My orders") +
      "</h1>" +
      (all
        ? '<div class="row">' +
          ["", "pending", "shipped", "delivered", "cancelled"]
            .map(
              (s) =>
                `<a class="${status === s ? "active" : ""}" href="#admin/1/${s}">${s || "All"}</a>`,
            )
            .join("") +
          "</div>"
        : "") +
      (data.orders
        .map(
          (o) =>
            `<a class="line" href="#${all ? "manage" : "order"}/${+o.id}"><strong>Order #${+o.id} ${esc(o.customer_name)}</strong>${esc(o.status)} · ${money(o.total_amount)} →</a>`,
        )
        .join("") || "No orders yet.") +
      (all
        ? `<div class="row">${n > 1 ? `<a href="#admin/${n - 1}/${esc(status)}">← Previous</a>` : ""}${n < data.pagination.totalPages ? `<a href="#admin/${n + 1}/${esc(status)}">Next →</a>` : ""}</div>`
        : "")
    );
  }
  if (r === "order" || r === "manage") {
    const all = r === "manage";
    const { order: o } = await api((all ? "/admin" : "") + "/orders/" + id);
    return `<div class="panel"><h2>Order #${id} · ${esc(o.status)}</h2>${esc(o.customer?.email)}${o.items.map((p) => `<div class="line"><strong>${esc(p.productName)}</strong>${+p.quantity} × ${money(p.unitPrice)}<b>${money(p.subtotal)}</b></div>`).join("")}<h3>Total ${money(o.totalAmount)}</h3>${all ? (o.status === "pending" ? button("shipped", "Mark shipped", id) : o.status === "shipped" ? button("delivered", "Mark delivered", id) : "") : o.status === "pending" ? button("cancel", "Cancel order", id) : ""}</div>`;
  }
  return '<a href="#shop">Back to shop</a>';
}
async function render() {
  const current = ++version;
  nav();
  const id = Number(location.hash.split("/")[1]) || 0;
  try {
    const result = await page(route(), id);
    if (current !== version) return;
    const [body, setup] = Array.isArray(result) ? result : [result];
    view.innerHTML =
      (demo ? '<div class="banner">Preview · Sample products only</div>' : "") +
      body;
    setup?.();
  } catch (e) {
    if (current === version)
      view.innerHTML = `<div class="panel"><h2>Could not load this page</h2>${esc(e.message)}${button("retry", "Retry")}<a href="?demo#shop">Preview sample products →</a></div>`;
  }
}
function go(hash) {
  if (location.hash === "#" + hash) render();
  else location.hash = hash;
}
async function action(a, id) {
  if (a === "browse")
    return $("#collection").scrollIntoView({ behavior: "smooth" });
  if (a === "prev" || a === "next") {
    slide = (slide + (a === "prev" ? 2 : 1)) % 3;
    $(".hero").outerHTML = hero();
    return;
  }
  if (a === "save") {
    saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    localStorage.setItem("favorites", JSON.stringify(saved));
    $("#query").oninput();
    return;
  }
  if (a === "logout") {
    logout();
    return go("shop");
  }
  if (["add", "minus", "plus", "remove"].includes(a)) {
    if (!user && !demo) return go("login");
    const old =
      (await cart()).items.find((p) => +p.product_id === id)?.quantity || 0;
    await setItem(
      id,
      a === "remove" ? 0 : Math.max(0, +old + (a === "minus" ? -1 : 1)),
    );
    return go("cart");
  }
  if (a === "clear") {
    if (!confirm("Remove all items?")) return;
    if (demo) previewCart = [];
    else await api("/cart", "DELETE");
    session.removeItem("checkout-" + user?.id);
  }
  if (a === "checkout") {
    if (!confirm("Place this order at current product prices?")) return;
    const name = "checkout-" + user.id,
      key = session.getItem(name) || crypto.randomUUID();
    session.setItem(name, key);
    const { order } = await api("/checkout", "POST", undefined, {
      "Idempotency-Key": key,
    });
    session.removeItem(name);
    quantity = 0;
    notify("Order confirmed");
    return go("order/" + order.orderId);
  }
  if (a === "cancel" && confirm("Cancel this order?"))
    await api("/orders/" + id + "/cancel", "PATCH");
  if (["shipped", "delivered"].includes(a) && confirm("Mark as " + a + "?"))
    await api("/admin/orders/" + id + "/status", "PATCH", { status: a });
  if (a === "delete" && confirm("Delete product?"))
    await api("/products/" + id, "DELETE");
  if (a === "unphoto" && confirm("Remove photo?"))
    await api("/products/" + id + "/image", "DELETE");
  await render();
}
async function submit(f) {
  const form = new FormData(f),
    body = Object.fromEntries(form),
    id = +f.dataset.id;
  if (f.id === "login") {
    const data = await api("/users/login", "POST", body);
    user = data.user;
    session.setItem("user", JSON.stringify(user));
    session.setItem("token", data.token);
    go("shop");
    await refreshCount();
    return;
  }
  if (f.id === "register") {
    await api("/users/register", "POST", body);
    notify("Account created. Sign in to continue.");
    return go("login");
  }
  if (f.id === "photo") {
    await api("/products/" + id + "/image", "PUT", form);
    notify("Photo updated");
    return render();
  }
  if (f.id === "editor") {
    body.stock = Number(body.stock);
    body.price = Number(body.price).toFixed(2);
    if (!body.description && !id) delete body.description;
    await api(
      id ? "/products/" + id : "/products",
      id ? "PATCH" : "POST",
      body,
    );
    notify("Product saved");
    go("inventory");
  }
}
async function run(fn, b) {
  if (busy) return;
  busy = true;
  if (b) b.disabled = true;
  try {
    await fn();
  } catch (e) {
    notify(e.message);
  } finally {
    busy = false;
    if (b) b.disabled = false;
  }
}
view.onclick = (e) => {
  const b = e.target.closest("[data-act]");
  if (b) run(() => action(b.dataset.act, +b.dataset.id), b);
};
view.onsubmit = (e) => {
  e.preventDefault();
  run(() => submit(e.target), e.submitter);
};
async function refreshCount() {
  if (user)
    try {
      quantity = (await cart()).summary.totalQuantity;
      nav();
    } catch (e) {
      notify(e.message);
    }
}
window.onhashchange = () => {
  window.scrollTo(0, 0);
  render();
};
render();
refreshCount();
