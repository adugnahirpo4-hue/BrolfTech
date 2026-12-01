$(document).ready(function () {
	var CART_KEY = 'ecommerceCart';
	var MAX_QTY = 10;

	function getCart() {
		try {
			var cart = JSON.parse(localStorage.getItem(CART_KEY));
			return Array.isArray(cart) ? cart : [];
		} catch (error) {
			return [];
		}
	}

	function saveCart(cart) {
		localStorage.setItem(CART_KEY, JSON.stringify(cart));
		renderAll();
	}

	function cleanPrice(value) {
		var match = String(value || '').match(/[0-9][0-9,]*(?:\.[0-9]+)?/);
		if (!match) {
			return 0;
		}
		return parseFloat(match[0].replace(/,/g, '')) || 0;
	}

	function clampQty(qty) {
		qty = parseInt(qty, 10) || 1;
		return Math.min(MAX_QTY, Math.max(1, qty));
	}

	function escapeHtml(value) {
		return $('<div>').text(value == null ? '' : String(value)).html();
	}

	function formatPrice(price) {
		return 'Rs.' + Number(price).toLocaleString('en-US');
	}

	function addToCart(item) {
		var cart = getCart();
		var existing = cart.find(function (cartItem) {
			return cartItem.name === item.name;
		});

		if (existing) {
			existing.qty = clampQty(existing.qty + item.qty);
		} else {
			cart.push({
				name: item.name,
				price: cleanPrice(item.price),
				qty: clampQty(item.qty),
				image: item.image || 'assets/images/product/img1.jpg'
			});
		}

		saveCart(cart);
		showToast(item.name + ' added to cart');
	}

	function removeFromCart(name) {
		var cart = getCart().filter(function (item) {
			return item.name !== name;
		});
		saveCart(cart);
		showToast(name + ' removed from cart');
	}

	function setCartQty(name, qty) {
		var cart = getCart();
		var item = cart.find(function (cartItem) {
			return cartItem.name === name;
		});

		if (item) {
			item.qty = clampQty(qty);
			saveCart(cart);
		}
	}

	function showToast(message) {
		$('.cart-toast').remove();
		$('<div class="cart-toast"></div>')
			.text(message)
			.appendTo('body');
		setTimeout(function () {
			$('.cart-toast').fadeOut(200, function () {
				$(this).remove();
			});
		}, 2200);
	}

	function renderCartBadge() {
		var count = getCart().reduce(function (total, item) {
			return total + item.qty;
		}, 0);

		var $cartDropdown = $('.shop-icon .dropdown').has('.cart-item');
		$cartDropdown.find('.cart-count-badge').remove();
		if (count > 0) {
			$cartDropdown.find('> img').after(
				'<span class="cart-count-badge" aria-label="' + count + ' items in cart">' + count + '</span>'
			);
		}
	}

	function renderCartDropdown() {
		var cart = getCart();
		var $tableBody = $('.shop-icon .dropdown-menu.cart-item table tbody');
		if (!$tableBody.length) {
			return;
		}

		if (cart.length === 0) {
			$tableBody.html('<tr><td colspan="6" class="center">Cart is empty</td></tr>');
			return;
		}

		var rows = cart.map(function (item) {
			return '<tr>' +
				'<td><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '"></td>' +
				'<td>' + escapeHtml(item.name) + '</td>' +
				'<td class="center">' + formatPrice(item.price) + '</td>' +
				'<td class="center">' +
					'<input type="number" class="cart-qty" value="' + item.qty + '" min="1" max="' + MAX_QTY + '">' +
				'</td>' +
				'<td class="center">' + formatPrice(item.price * item.qty) +
					' <a href="#" class="dropdown-remove" title="Remove ' + escapeHtml(item.name) + '">&times;</a>' +
				'</td>' +
				'</tr>';
		}).join('');

		$tableBody.html(rows);
	}

	function renderCartPage() {
		var $tableBody = $('#cart-items-table');
		if (!$tableBody.length) {
			return;
		}

		var cart = getCart();
		if (cart.length === 0) {
			$tableBody.html('<tr><td colspan="6" class="center">Your cart is empty</td></tr>');
			updateCartSummary(cart);
			return;
		}

		var rows = cart.map(function (item) {
			return '<tr>' +
				'<td><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '"></td>' +
				'<td>' + escapeHtml(item.name) + '</td>' +
				'<td class="center">' + formatPrice(item.price) + '</td>' +
				'<td class="center">' +
					'<div class="qty">' +
						'<div class="prev">-</div>' +
						'<input type="number" class="cart-number" value="' + item.qty + '" min="1" max="' + MAX_QTY + '">' +
						'<div class="next">+</div>' +
					'</div>' +
				'</td>' +
				'<td class="center">' + formatPrice(item.price * item.qty) + '</td>' +
				'<td><a href="#" class="remove-item">Remove</a></td>' +
				'</tr>';
		}).join('');

		$tableBody.html(rows);
		updateCartSummary(cart);
	}

	function updateCartSummary(cart) {
		var itemCount = cart.reduce(function (total, item) {
			return total + item.qty;
		}, 0);
		var total = cart.reduce(function (sum, item) {
			return sum + item.price * item.qty;
		}, 0);

		$('#cart-product-count').text(cart.length);
		$('#cart-item-count').text(itemCount);
		$('#cart-total').text(formatPrice(total));
	}

	function renderAll() {
		renderCartBadge();
		renderCartDropdown();
		renderCartPage();
	}

	$('.mobile-menu-btn').on('click', function () {
		$('nav ul').slideToggle();
		$(this).find('span').toggleClass('active');
	});

	$(window).on('resize', function () {
		if ($(window).width() > 768) {
			$('nav ul').show();
		}
	});

	/* Product cards */
	$(document).on('click', '.product-detail > a', function (e) {
		e.preventDefault();
		var $product = $(this).closest('.product');
		var name = $product.find('h2').first().text().trim();
		var price = $product.find('p').first().text();
		var image = $product.find('img').first().attr('src') || 'assets/images/product/img1.jpg';

		if (!name) {
			return;
		}

		addToCart({ name: name, price: cleanPrice(price), qty: 1, image: image });
		var $button = $(this);
		$button.text('Added!').addClass('cart-added');
		setTimeout(function () {
			$button.text('Add to Cart').removeClass('cart-added');
		}, 1600);
	});

	/* Product detail page */
	$('#cart-form').on('submit', function (e) {
		e.preventDefault();
		var qty = clampQty($(this).find('.cart-number').val());
		addToCart({
			name: $('.product-name h2').text().trim() || 'Product',
			price: cleanPrice($('.product-price h3').text()),
			qty: qty,
			image: $('.larg-img img').attr('src') || 'assets/images/product/img1.jpg'
		});
	});

	/* Cart dropdown quantity and remove controls */
	$(document).on('change', '.cart-qty', function () {
		var name = $(this).closest('tr').find('td:eq(1)').text();
		setCartQty(name, $(this).val());
	});

	$(document).on('click', '.dropdown-remove', function (e) {
		e.preventDefault();
		var name = $(this).closest('tr').find('td:eq(1)').text();
		removeFromCart(name);
	});

	/* Cart page quantity and remove controls */
	$(document).on('change', '.cart-number', function () {
		var name = $(this).closest('tr').find('td:eq(1)').text();
		setCartQty(name, $(this).val());
	});

	$(document).on('click', '.prev', function () {
		var $input = $(this).siblings('.cart-number');
		if ($input.length) {
			$input.val(clampQty(parseInt($input.val(), 10) - 1)).trigger('change');
		}
	});

	$(document).on('click', '.next', function () {
		var $input = $(this).siblings('.cart-number');
		if ($input.length) {
			$input.val(clampQty(parseInt($input.val(), 10) + 1)).trigger('change');
		}
	});

	$(document).on('click', '.remove-item', function (e) {
		e.preventDefault();
		var name = $(this).closest('tr').find('td:eq(1)').text();
		removeFromCart(name);
	});

	$('.checkout-total a').on('click', function (e) {
		if (getCart().length === 0) {
			e.preventDefault();
			showToast('Your cart is empty');
		}
	});

	renderAll();
});
