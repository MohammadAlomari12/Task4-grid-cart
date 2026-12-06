const productsGrid = document.querySelector('#products-grid');
const cartContent = document.querySelector('#cart-content');
const cartCount = document.querySelector('#cart-count');
const cartStatus = document.querySelector('#cart-status');
const orderDialog = document.querySelector('#order-dialog');
const orderSummary = document.querySelector('#order-summary');
const startNewOrderButton = document.querySelector('#start-new-order');
const cart = new Map();
let products = [];
let lastFocusedElement = null;

const money = (amount) => `$${amount.toFixed(2)}`;

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createAssetImage(fileName, className) {
  const image = createElement('img', className);
  image.src = `assets/images/${fileName}`;
  image.alt = '';
  image.setAttribute('aria-hidden', 'true');
  return image;
}

function productById(id) {
  return products.find((product) => product.id === id);
}

function quantityFor(id) {
  return cart.get(id) || 0;
}

function createCartIcon() {
  return createAssetImage('icon-add-to-cart.svg', 'cart-icon');
}

function createProductImage(product, compact = false) {
  const picture = createElement('picture', `${compact ? 'summary-picture' : 'product-picture'} has-fallback`);
  const imageId = product.imageId || product.id;
  const sources = [];

  if (!compact) {
    const mobileSource = document.createElement('source');
    mobileSource.media = '(max-width: 40rem)';
    mobileSource.srcset = `assets/images/image-${imageId}-mobile.jpg`;

    const tabletSource = document.createElement('source');
    tabletSource.media = '(max-width: 64rem)';
    tabletSource.srcset = `assets/images/image-${imageId}-tablet.jpg`;
    sources.push(mobileSource, tabletSource);
  }

  const image = createElement('img', 'product-photo');
  image.alt = compact ? '' : product.name;
  image.loading = 'eager';
  image.addEventListener('load', () => picture.classList.remove('has-fallback'), { once: true });
  image.addEventListener('error', () => {
    image.hidden = true;
    picture.classList.add('has-fallback');
  }, { once: true });
  image.src = `assets/images/image-${imageId}-${compact ? 'thumbnail' : 'desktop'}.jpg`;

  const fallback = createElement('span', 'product-art', product.art);
  fallback.setAttribute('aria-hidden', 'true');
  picture.append(...sources, image, fallback);
  return picture;
}

function setQuantity(id, quantity) {
  const activeElement = document.activeElement;
  const activeCard = activeElement.closest?.('.product-card');
  const activeCartItem = activeElement.closest?.('.cart-item');
  const focusProductId = activeCard?.dataset.productId || activeCartItem?.dataset.productId;
  const focusAction = activeElement.dataset?.action;

  if (quantity > 0) {
    cart.set(id, quantity);
  } else {
    cart.delete(id);
  }

  render();

  if (focusProductId && focusAction) {
    const refreshedCard = [...productsGrid.querySelectorAll('.product-card')]
      .find((card) => card.dataset.productId === focusProductId);
    const refreshedCartItem = [...cartContent.querySelectorAll('.cart-item')]
      .find((item) => item.dataset.productId === focusProductId);
    const nextAction = focusAction === 'add' ? 'increase' : focusAction;
    const focusTarget = refreshedCard?.querySelector(`[data-action="${nextAction}"]`)
      || refreshedCard?.querySelector('button')
      || refreshedCartItem?.querySelector('button')
      || cartContent.querySelector('button')
      || productsGrid.querySelector('button');
    focusTarget?.focus();
  }
}

function createQuantityControl(product, quantity) {
  const control = createElement('div', 'quantity-control');
  control.setAttribute('role', 'group');
  control.setAttribute('aria-label', `${quantity} ${product.name} in cart`);

  const decrease = createElement('button', 'quantity-button');
  decrease.type = 'button';
  decrease.dataset.action = 'decrease';
  decrease.setAttribute('aria-label', `Decrease ${product.name} quantity`);
  decrease.append(createAssetImage('icon-decrement-quantity.svg', 'quantity-icon'));
  decrease.addEventListener('click', () => setQuantity(product.id, quantity - 1));

  const value = createElement('span', 'quantity-value', String(quantity));
  value.setAttribute('aria-live', 'polite');

  const increase = createElement('button', 'quantity-button');
  increase.type = 'button';
  increase.dataset.action = 'increase';
  increase.setAttribute('aria-label', `Increase ${product.name} quantity`);
  increase.append(createAssetImage('icon-increment-quantity.svg', 'quantity-icon'));
  increase.addEventListener('click', () => setQuantity(product.id, quantity + 1));

  control.append(decrease, value, increase);
  return control;
}

function createProductCard(product) {
  const quantity = quantityFor(product.id);
  const card = createElement('article', 'product-card');
  card.dataset.productId = product.id;
  const visual = createElement('div', `product-visual tone-${product.tone}`);
  visual.setAttribute('aria-hidden', 'true');
  visual.append(createProductImage(product));

  const action = quantity
    ? createQuantityControl(product, quantity)
    : createElement('button', 'add-button');

  if (!quantity) {
    action.type = 'button';
    action.dataset.action = 'add';
    action.setAttribute('aria-label', `Add ${product.name} to cart`);
    action.append(createCartIcon(), document.createTextNode('Add to Cart'));
    action.addEventListener('click', () => setQuantity(product.id, 1));
  }

  const details = createElement('div', 'product-details');
  details.append(
    createElement('p', 'product-category', product.category),
    createElement('h3', 'product-name', product.name),
    createElement('p', 'product-price', money(product.price))
  );
  card.append(visual, action, details);
  return card;
}

function createCartItem(product, quantity) {
  const item = createElement('li', 'cart-item');
  item.dataset.productId = product.id;
  const details = createElement('div', 'cart-item-details');
  details.append(
    createElement('h3', 'cart-item-name', product.name),
    createElement('p', 'cart-item-price')
  );
  const price = details.querySelector('.cart-item-price');
  price.append(
    createElement('strong', 'cart-item-quantity', `${quantity}x`),
    createElement('span', 'cart-item-unit-price', `@ ${money(product.price)}`),
    createElement('strong', 'cart-item-subtotal', money(product.price * quantity))
  );

  const remove = createElement('button', 'remove-button');
  remove.type = 'button';
  remove.dataset.action = 'remove';
  remove.setAttribute('aria-label', `Remove ${product.name} from cart`);
  remove.append(createAssetImage('icon-remove-item.svg', 'remove-icon'));
  remove.addEventListener('click', () => setQuantity(product.id, 0));
  item.append(details, remove);
  return item;
}

function createEmptyCart() {
  const empty = createElement('div', 'empty-cart');
  const illustration = createAssetImage('illustration-empty-cart.svg', 'empty-illustration');
  empty.append(
    illustration,
    createElement('p', '', 'Your added items will appear here')
  );
  return empty;
}

function createCartContents(items) {
  const wrapper = createElement('div', 'cart-filled');
  const list = createElement('ul', 'cart-items');
  items.forEach(({ product, quantity }) => {
    list.append(createCartItem(product, quantity));
  });

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalRow = createElement('div', 'order-total');
  totalRow.append(
    createElement('span', '', 'Order Total'),
    createElement('strong', '', money(total))
  );

  const note = createElement('p', 'carbon-note');
  note.append(
    createAssetImage('icon-carbon-neutral.svg', 'carbon-icon'),
    document.createTextNode(' This is a '),
    createElement('strong', '', 'carbon-neutral'),
    document.createTextNode(' delivery')
  );

  const confirm = createElement('button', 'primary-button', 'Confirm Order');
  confirm.type = 'button';
  confirm.id = 'confirm-order';
  confirm.addEventListener('click', openOrderDialog);
  wrapper.append(list, totalRow, note, confirm);
  return wrapper;
}

function renderCart() {
  const items = [...cart.entries()]
    .map(([id, quantity]) => ({ product: productById(id), quantity }))
    .filter((item) => item.product);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = `(${itemCount})`;
  cartStatus.textContent = `Cart contains ${itemCount} ${itemCount === 1 ? 'item' : 'items'}.`;
  cartContent.replaceChildren(
    items.length ? createCartContents(items) : createEmptyCart()
  );
}

function renderProducts() {
  productsGrid.replaceChildren(...products.map(createProductCard));
}

function render() {
  renderProducts();
  renderCart();
}

function populateOrderSummary() {
  const items = [...cart.entries()]
    .map(([id, quantity]) => ({ product: productById(id), quantity }))
    .filter((item) => item.product);
  const list = createElement('ul', 'summary-items');
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  items.forEach(({ product, quantity }) => {
    const row = createElement('li', 'summary-item');
    const details = createElement('div', 'summary-details');
    details.append(
      createElement('h3', 'summary-name', product.name),
      createElement('p', 'summary-quantity', `${quantity}x @ ${money(product.price)}`)
    );
    row.append(
      createProductImage(product, true),
      details,
      createElement('strong', 'summary-subtotal', money(product.price * quantity))
    );
    list.append(row);
  });

  const totalRow = createElement('div', 'summary-total');
  totalRow.append(
    createElement('span', '', 'Order Total'),
    createElement('strong', '', money(total))
  );
  orderSummary.replaceChildren(list, totalRow);
}

function openOrderDialog() {
  if (cart.size === 0) return;
  lastFocusedElement = document.activeElement;
  populateOrderSummary();
  orderDialog.showModal();
  document.querySelector('#confirmation-title').focus();
}

function resetOrder() {
  cart.clear();
  render();
  orderDialog.close();
  cartStatus.textContent = 'Your order has been cleared.';
  productsGrid.querySelector('.add-button')?.focus();
}

orderDialog.addEventListener('close', () => {
  if (lastFocusedElement?.isConnected && !lastFocusedElement.disabled) {
    lastFocusedElement.focus();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && orderDialog.open) {
    orderDialog.close();
  }
});

orderDialog.addEventListener('click', (event) => {
  if (event.target === orderDialog) orderDialog.close();
});

startNewOrderButton.addEventListener('click', resetOrder);

async function loadProducts() {
  try {
    const response = await fetch('./data.json');
    if (!response.ok) {
      throw new Error(`Product data request failed with status ${response.status}.`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Product data must be a non-empty array.');
    }

    products = data;
    render();
  } catch (error) {
    console.error('Unable to load the product list.', error);
    productsGrid.replaceChildren(
      createElement('p', 'load-error', 'The desserts could not be loaded. Please run this project through a local web server and try again.')
    );
  }
}

loadProducts();
