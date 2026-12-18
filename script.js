
const API = "http://localhost:8080/api";   

let myOrder = [];
let Eligibility = null;     
let canBuyAlcohol = false;   
let nextCartId = 1;
let quoteCounter = 0;       
const userNameInput = document.getElementById('user-name');
const userAgeInput = document.getElementById('user-age');
const statusCoupleRadio = document.getElementById('status-couple');
const statusSingleRadio = document.getElementById('status-single');

const btnCheckEligibility = document.getElementById('btn-check-eligibility');
const eligibilityStatusMsg = document.getElementById('eligibility-status-msg');
const snackWarningMsg = document.getElementById('snack-warning-msg');

const addButtons = document.querySelectorAll('.btn-add');

const cartTicketsList = document.getElementById('cart-tickets-list');
const cartSnacksList = document.getElementById('cart-snacks-list');

const subtotalAmount = document.getElementById('subtotal-amount');
const coupleDiscountRow = document.getElementById('couple-discount-row');
const coupleDiscountAmount = document.getElementById('couple-discount-amount');
const bulkDiscountRow = document.getElementById('bulk-discount-row');
const bulkDiscountAmount = document.getElementById('bulk-discount-amount');
const finalTotalAmount = document.getElementById('final-total-amount');
const btnCheckout = document.getElementById('btn-checkout');


window.addEventListener('load', () => {
  userNameInput.value = '';
  userAgeInput.value = '';
  statusCoupleRadio.checked = false;
  statusSingleRadio.checked = false;
  loadMenu();
  renderCart();
});


async function loadMenu() {
  try {
    const response = await fetch(API + "/menu");
    if (!response.ok) {
      throw new Error("Menu request failed");
    }
    const menuItems = await response.json();

    addButtons.forEach((button) => {
      const item = menuItems.find((m) => m.code === button.dataset.id);
      if (item) {
        button.dataset.name = item.name;
        button.dataset.price = item.price;
        
        button.previousElementSibling.textContent = item.name + " - $" + item.price.toFixed(2);
      }
    });
  } catch (error) {
    eligibilityStatusMsg.textContent = "Cannot load the menu. Is the backend running on port 8080?";
    eligibilityStatusMsg.className = "status-msg error";
  }
}


async function checkEligibility() {
  const username = userNameInput.value.trim();
  const age = parseInt(userAgeInput.value, 10);

  if (!username | isNaN(age) | age < 1) {
    eligibilityStatusMsg.textContent = "Please enter your name and a valid age.";
    eligibilityStatusMsg.className = "status-msg error";
    Eligibility = null;
    userAge = null;
    renderCart();
    return;
  }

  if (!statusSingleRadio.checked && !statusCoupleRadio.checked) {
    eligibilityStatusMsg.textContent = "Please select Single or Couple.";
    eligibilityStatusMsg.className = "status-msg error";
    Eligibility = null;
    userAge = null;
    renderCart();
    return;
  }

  try {
    const response = await fetch(API + "/eligibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: username, age: age })
    });
    const data = await response.json();

    if (!response.ok) {
      
      eligibilityStatusMsg.textContent = data.message;
      eligibilityStatusMsg.className = "status-msg error";
      Eligibility = null;
      userAge = null;
      renderCart();
      return;
    }

   
    userAge = age;
    Eligibility = data.category.toLowerCase();   
    canBuyAlcohol = data.canBuyAlcohol;

    eligibilityStatusMsg.textContent = data.message;
    eligibilityStatusMsg.className = "status-msg success";
    snackWarningMsg.classList.add('hidden');

   
    const before = myOrder.length;
    myOrder = myOrder.filter((item) => {
      if (item.type === 'ticket') {
        return item.id.includes(Eligibility === 'kids' ? 'kid' : 'adult');
      }
      if (item.type === 'alcohol') {
        return canBuyAlcohol;
      }
      return true;
    });
    if (myOrder.length < before) {
      snackWarningMsg.textContent = "Some items were removed because they don't match your eligibility.";
      snackWarningMsg.classList.remove('hidden');
    }

    renderCart();
  } catch (error) {
    eligibilityStatusMsg.textContent = "Cannot reach the server. Is the backend running?";
    eligibilityStatusMsg.className = "status-msg error";
  }
}

btnCheckEligibility.addEventListener('click', checkEligibility);


[userNameInput, userAgeInput].forEach((el) => {
  el.addEventListener('input', () => {
    Eligibility = null;
    userAge = null;
    eligibilityStatusMsg.classList.add('hidden');
    renderCart();
  });
});


addButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const itemId = button.dataset.id;       
    const itemName = button.dataset.name;
    const itemPrice = parseFloat(button.dataset.price);
    const itemType = button.dataset.type;

    
    if (Eligibility === null || userAge === null) {
      if (itemType === 'ticket') {
        eligibilityStatusMsg.textContent = "Please check your eligibility first!";
        eligibilityStatusMsg.className = "status-msg error";
      } else {
        snackWarningMsg.textContent = "Please check your eligibility first (Section 1).";
        snackWarningMsg.classList.remove('hidden');
      }
      return;
    }

    
    if (itemType === 'ticket') {
      if (Eligibility === 'kids' && itemId.includes('adult')) {
        eligibilityStatusMsg.textContent = "Sorry, you qualify for kids tickets only.";
        eligibilityStatusMsg.className = "status-msg error";
        return;
      }
      if (Eligibility === 'adults' && itemId.includes('kid')) {
        eligibilityStatusMsg.textContent = "Adults must purchase adult category tickets.";
        eligibilityStatusMsg.className = "status-msg error";
        return;
      }
    }

    if (itemType === 'alcohol' && !canBuyAlcohol) {
      snackWarningMsg.textContent = "Sorry, you don't qualify for alcoholic drinks (18+ only).";
      snackWarningMsg.classList.remove('hidden');
      return;
    }

    snackWarningMsg.classList.add('hidden');

    myOrder.push({
      cartId: nextCartId++,
      id: itemId,
      name: itemName,
      price: itemPrice,
      type: itemType
    });
    renderCart();
  });
});


function deleteCartItem(cartId) {
  myOrder = myOrder.filter((item) => item.cartId !== cartId);
  snackWarningMsg.classList.add('hidden');
  renderCart();
}

[cartTicketsList, cartSnacksList].forEach((list) => {
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-delete');
    if (btn) {
      deleteCartItem(Number(btn.dataset.cartId));
    }
  });
});


statusCoupleRadio.addEventListener('change', renderCart);
statusSingleRadio.addEventListener('change', renderCart);


function renderCart() {
  cartTicketsList.innerHTML = '';
  cartSnacksList.innerHTML = '';

  const ticketItems = myOrder.filter((item) => item.type === 'ticket');
  const snackItems = myOrder.filter((item) => item.type !== 'ticket');

  if (ticketItems.length === 0) {
    cartTicketsList.innerHTML = '<li class="empty-msg">No tickets selected yet.</li>';
  } else {
    ticketItems.forEach((item) => cartTicketsList.appendChild(createCartRow(item)));
  }

  if (snackItems.length === 0) {
    cartSnacksList.innerHTML = '<li class="empty-msg">No snacks added yet.</li>';
  } else {
    snackItems.forEach((item) => cartSnacksList.appendChild(createCartRow(item)));
  }

  calculateBill();   
}

function createCartRow(item) {
  const li = document.createElement('li');

  const label = document.createElement('span');
  label.textContent = `${item.name} - $${item.price.toFixed(2)}`;

  const del = document.createElement('button');
  del.className = 'btn btn-delete';
  del.textContent = 'Delete';
  del.dataset.cartId = item.cartId;

  li.appendChild(label);
  li.appendChild(del);
  return li;
}


function buildOrderBody() {
  
  const counts = {};
  myOrder.forEach((item) => {
    counts[item.id] = (counts[item.id] || 0) + 1;
  });

  const items = [];
  for (const code in counts) {
    items.push({ itemCode: code, quantity: counts[code] });
  }

  return {
    customerName: userNameInput.value.trim(),
    age: userAge,
    attendanceType: statusCoupleRadio.checked ? "COUPLE" : "SINGLE",
    items: items
  };
}


async function calculateBill() {
  const hasTicket = myOrder.some((item) => item.type === 'ticket');
  const localSubtotal = myOrder.reduce((sum, item) => sum + item.price, 0);

  btnCheckout.disabled = true;

  
  if (!hasTicket || Eligibility === null) {
    subtotalAmount.textContent = "$" + localSubtotal.toFixed(2);
    coupleDiscountRow.classList.add('hidden');
    bulkDiscountRow.classList.add('hidden');
    finalTotalAmount.textContent = "$" + localSubtotal.toFixed(2);
    return;
  }

  const thisRequest = ++quoteCounter;

  try {
    const response = await fetch(API + "/orders/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOrderBody())
    });
    const data = await response.json();

    
    if (thisRequest !== quoteCounter) {
      return;
    }

    if (!response.ok) {
      snackWarningMsg.textContent = data.message;
      snackWarningMsg.classList.remove('hidden');
      return;
    }

    subtotalAmount.textContent = "$" + data.subtotal.toFixed(2);

    if (data.coupleDiscount > 0) {
      coupleDiscountRow.classList.remove('hidden');
      coupleDiscountAmount.textContent = "-$" + data.coupleDiscount.toFixed(2);
    } else {
      coupleDiscountRow.classList.add('hidden');
    }
    if (data.bulkDiscount > 0) {
      bulkDiscountRow.classList.remove('hidden');
      bulkDiscountAmount.textContent = "-$" + data.bulkDiscount.toFixed(2);
    } else {
      bulkDiscountRow.classList.add('hidden');
    }

    finalTotalAmount.textContent = "$" + data.total.toFixed(2);
    btnCheckout.disabled = false;
  } catch (error) {
    snackWarningMsg.textContent = "Cannot reach the server. Is the backend running?";
    snackWarningMsg.classList.remove('hidden');
  }
}


btnCheckout.addEventListener('click', async () => {
  btnCheckout.disabled = true;

  try {
    const response = await fetch(API + "/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOrderBody())
    });
    const data = await response.json();

    if (!response.ok) {
      snackWarningMsg.textContent = data.message;
      snackWarningMsg.classList.remove('hidden');
      btnCheckout.disabled = false;
      return;
    }

    
    let receipt = "Thank you " + data.customerName + "!\nOrder number: " + data.orderId + "\n\n";
    data.lines.forEach((line) => {
      receipt += line.quantity + " x " + line.name + " = $" + line.lineTotal.toFixed(2) + "\n";
    });
    receipt += "\nTotal: $" + data.total.toFixed(2);
    alert(receipt);

    myOrder = [];
    renderCart();
  } catch (error) {
    snackWarningMsg.textContent = "Cannot reach the server. Is the backend running?";
    snackWarningMsg.classList.remove('hidden');
    btnCheckout.disabled = false;
  }
});