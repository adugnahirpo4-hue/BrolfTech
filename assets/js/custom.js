$(document).ready(function () {
	var CART_KEY = 'ecommerceCart';
	var MAX_QTY = 10;
	var $hero = $('.slider').first();
	var $heroSlides = $hero.children('[data-hero-slide]');

	if ($heroSlides.length > 1) {
		var $heroDots = $hero.find('[data-hero-dot]');
		var $heroToggle = $hero.find('.hero-toggle');
		var activeHeroSlide = 0;
		var heroTimer = null;
		var pointerInsideHero = false;
		var focusInsideHero = false;
		var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var heroPaused = Boolean(reducedMotion);

		function showHeroSlide(index) {
			activeHeroSlide = (index + $heroSlides.length) % $heroSlides.length;
			$heroSlides.removeClass('is-active').attr('aria-hidden', 'true');
			$heroSlides.eq(activeHeroSlide).addClass('is-active').attr('aria-hidden', 'false');
			$heroDots.removeClass('is-active').attr('aria-pressed', 'false');
			$heroDots.eq(activeHeroSlide).addClass('is-active').attr('aria-pressed', 'true');
			$hero.find('.hero-current').text(('0' + (activeHeroSlide + 1)).slice(-2));
		}

		function updateHeroToggle() {
			var label = heroPaused ? 'Resume automatic slide rotation' : 'Pause automatic slide rotation';
			$heroToggle.attr('aria-label', label);
			$heroToggle.find('i').attr('class', heroPaused ? 'bi bi-play-fill' : 'bi bi-pause-fill');
			$heroToggle.find('span').text(heroPaused ? 'Play' : 'Pause');
		}

		function stopHeroTimer() {
			window.clearTimeout(heroTimer);
			heroTimer = null;
		}

		function scheduleHeroSlide() {
			stopHeroTimer();
			if (heroPaused || pointerInsideHero || focusInsideHero || document.hidden) {
				return;
			}
			heroTimer = window.setTimeout(function () {
				showHeroSlide(activeHeroSlide + 1);
				scheduleHeroSlide();
			}, 6000);
		}

		$hero.find('.hero-previous').on('click', function () {
			showHeroSlide(activeHeroSlide - 1);
			scheduleHeroSlide();
		});
		$hero.find('.hero-next').on('click', function () {
			showHeroSlide(activeHeroSlide + 1);
			scheduleHeroSlide();
		});
		$heroDots.on('click', function () {
			showHeroSlide(parseInt($(this).attr('data-hero-dot'), 10));
			scheduleHeroSlide();
		});
		$heroToggle.on('click', function () {
			heroPaused = !heroPaused;
			if (!heroPaused) {
				focusInsideHero = false;
			}
			updateHeroToggle();
			scheduleHeroSlide();
		});
		$hero.on('mouseenter', function () {
			pointerInsideHero = true;
			stopHeroTimer();
		}).on('mouseleave', function () {
			pointerInsideHero = false;
			scheduleHeroSlide();
		}).on('focusin', function () {
			focusInsideHero = true;
			stopHeroTimer();
		}).on('focusout', function () {
			window.setTimeout(function () {
				focusInsideHero = $hero.find(':focus').not('.hero-toggle').length > 0;
				scheduleHeroSlide();
			}, 0);
		});
		$(document).on('visibilitychange', scheduleHeroSlide);

		showHeroSlide(0);
		updateHeroToggle();
		scheduleHeroSlide();
	}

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
		var $cartDropdown = $('.shop-icon .dropdown-menu.cart-item');
		var $tableBody = $('.shop-icon .dropdown-menu.cart-item table tbody');
		if (!$tableBody.length) {
			return;
		}

		if (!$cartDropdown.children('.view-cart-link').length) {
			$cartDropdown.append('<a class="view-cart-link" href="cart.html">View full cart</a>');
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
			$tableBody.html(
				'<tr><td colspan="6" class="cart-empty-cell">' +
					'<div class="cart-empty-state">' +
						'<span>0</span>' +
						'<h3>Your cart is empty</h3>' +
						'<p>Explore EMAKO collections and add an item you love.</p>' +
						'<a href="shop.html">Start shopping</a>' +
					'</div>' +
				'</td></tr>'
			);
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
		$('#cart-subtotal').text(formatPrice(total));
		$('#cart-total').text(formatPrice(total));
	}

	function renderAll() {
		renderCartBadge();
		renderCartDropdown();
		renderCartPage();
	}

	var ACCOUNT_KEY = 'emakoAccountProfile';

	function getAccountProfile() {
		var defaults = {
			fname: 'John',
			lname: 'Doe',
			email: 'john_doe@mail.com',
			cname: '',
			country: 'ethiopia',
			city: 'addis-ababa',
			address: 'Bole, Addis Ababa',
			tel: '',
			mobile: '',
			image: 'assets/images/product/img5.jpg'
		};
		try {
			return $.extend({}, defaults, JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || {});
		} catch (error) {
			return defaults;
		}
	}

	function applyAccountProfile(profile) {
		var name = (profile.fname + ' ' + profile.lname).trim();
		$('.profile-img h2').text(name);
		$('.profile-img p').text(profile.email);
		$('.profile-img img').attr('src', profile.image || 'assets/images/product/img5.jpg');

		var accountForm = $('.account-detail .checkout-form');
		if (accountForm.length) {
			['fname', 'lname', 'email', 'cname', 'country', 'city', 'address', 'tel', 'mobile'].forEach(function (field) {
				var $field = accountForm.find('[name="' + field + '"], #' + field);
				if ($field.length) {
					if ($field.is('select') || $field.is('textarea') || $field.is('input')) {
						$field.val(profile[field] || '');
					}
				}
			});
		}
	}

	applyAccountProfile(getAccountProfile());

	if (window.location.pathname.toLowerCase().indexOf('account.html') !== -1) {
	$('.account-detail .checkout-form').on('submit', function (e) {
		e.preventDefault();
		var form = this;
		if (!form.checkValidity()) {
			form.reportValidity();
			return;
		}

		var profile = {};
		$(form).serializeArray().forEach(function (field) {
			profile[field.name] = field.value.trim();
		});
		profile.image = getAccountProfile().image;
		localStorage.setItem(ACCOUNT_KEY, JSON.stringify(profile));
		applyAccountProfile(profile);

		$('.account-form-status').remove();
		$('<p class="account-form-status">Profile updated successfully.</p>').insertAfter($(form));
		showToast('Profile updated successfully');
	});

	$('#profile-photo').on('change', function () {
		var file = this.files && this.files[0];
		if (!file) {
			return;
		}
		if (!/^image\//.test(file.type)) {
			showToast('Please select an image file');
			return;
		}

		var reader = new FileReader();
		reader.onload = function () {
			var profile = getAccountProfile();
			profile.image = reader.result;
			try {
				localStorage.setItem(ACCOUNT_KEY, JSON.stringify(profile));
				applyAccountProfile(profile);
				showToast('Profile photo updated');
			} catch (error) {
				showToast('The selected photo is too large');
			}
		};
		reader.readAsDataURL(file);
	});
	}

	$('.profile > ul a').filter(function () {
		return $(this).text().toLowerCase().indexOf('logout') !== -1;
	}).attr('href', '#').on('click', function (e) {
		e.preventDefault();
		if (window.confirm('Log out of your EMAKO account?')) {
			localStorage.removeItem(ACCOUNT_KEY);
			window.location.href = 'index.html';
		}
	});

	if (window.location.pathname.toLowerCase().indexOf('change-password.html') !== -1) {
		$(document).on('click', '.password-toggle', function () {
			var $input = $('#' + $(this).attr('data-target'));
			var isHidden = $input.attr('type') === 'password';
			$input.attr('type', isHidden ? 'text' : 'password');
			$(this).text(isHidden ? 'Hide' : 'Show');
		});

		$('#new_password').on('input', function () {
			var password = $(this).val();
			var score = 0;
			if (password.length >= 8) score++;
			if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
			if (/[0-9]/.test(password)) score++;
			if (/[^A-Za-z0-9]/.test(password)) score++;

			var labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
			$('.strength-bars span').removeClass('active warning');
			$('.strength-bars span').each(function (index) {
				if (index < score) {
					$(this).addClass(score < 3 ? 'warning' : 'active');
				}
			});
			$('.password-strength p').text(labels[score] + ' - use 8+ characters with a number and symbol.');
		});

		$('.account-detail .checkout-form').on('submit', function (e) {
			e.preventDefault();
			var oldPassword = $('#old_password').val();
			var newPassword = $('#new_password').val();
			var confirmPassword = $('#confirm_password').val();
			$('.account-form-status').remove();

			if (!oldPassword || !newPassword || !confirmPassword) {
				$('<p class="account-form-status error">Please complete all password fields.</p>').insertAfter($(this));
				return;
			}
			if (newPassword.length < 8) {
				$('<p class="account-form-status error">New password must be at least 8 characters.</p>').insertAfter($(this));
				return;
			}
			if (newPassword !== confirmPassword) {
				$('<p class="account-form-status error">New password and confirmation do not match.</p>').insertAfter($(this));
				return;
			}

			this.reset();
			$('<p class="account-form-status">Password updated successfully.</p>').insertAfter($(this));
			showToast('Password updated successfully');
		});
	}

	if (window.location.pathname.toLowerCase().indexOf('orders.html') !== -1) {
		try {
			var savedOrders = JSON.parse(localStorage.getItem('emakoOrders')) || [];
			savedOrders.forEach(function (order) {
				var date = new Date(order.date);
				var dateText = isNaN(date.getTime()) ? 'Recent order' : date.toLocaleDateString();
				var amount = Number(order.total || 0).toLocaleString('en-US');
				$('.order-detail table tbody').prepend(
					'<tr>' +
						'<td>' + escapeHtml(dateText) + '</td>' +
						'<td>' + escapeHtml(order.ref) + '</td>' +
						'<td>' + escapeHtml(amount) + '</td>' +
						'<td>' + escapeHtml(order.payment) + '</td>' +
						'<td><span class="order-status confirmed">Confirmed</span></td>' +
						'<td><a href="#" class="view-order">View</a></td>' +
					'</tr>'
				);
			});
		} catch (error) {}

		function updateOrderSummary() {
			var $rows = $('.order-detail table tbody tr');
			var confirmed = $rows.filter(function () {
				return $(this).find('.order-status.confirmed').length > 0;
			}).length;
			var pending = $rows.filter(function () {
				return $(this).find('.order-status.pending').length > 0;
			}).length;
			$('#all-orders-count').text($rows.length);
			$('#pending-orders-count').text(pending);
			$('#confirmed-orders-count').text(confirmed);
		}

		updateOrderSummary();

		$('#order-status-filter').on('change', function () {
			var status = $(this).val();
			$('.order-detail table tbody tr').each(function () {
				var rowStatus = $(this).find('.order-status');
				var matches = status === 'all' ||
					(status === 'pending' && rowStatus.hasClass('pending')) ||
					(status === 'confirmed' && rowStatus.hasClass('confirmed'));
				$(this).toggle(matches);
			});
		});

		$('.order-detail table tbody').on('click', 'a', function (e) {
			e.preventDefault();
			var $row = $(this).closest('tr');
			var values = $row.find('td');
			$('<div class="order-detail-modal" role="dialog" aria-modal="true">' +
				'<div class="modal-card">' +
					'<h3>Order Details</h3>' +
					'<dl>' +
						'<dt>Order date</dt><dd>' + escapeHtml($(values[0]).text()) + '</dd>' +
						'<dt>Order reference</dt><dd>' + escapeHtml($(values[1]).text()) + '</dd>' +
						'<dt>Amount</dt><dd>Rs.' + escapeHtml($(values[2]).text()) + '</dd>' +
						'<dt>Payment</dt><dd>' + escapeHtml($(values[3]).text()) + '</dd>' +
						'<dt>Status</dt><dd>' + escapeHtml($(values[4]).text()) + '</dd>' +
					'</dl>' +
					'<button type="button" class="close-order-modal">Close</button>' +
				'</div>' +
			'</div>').appendTo('body');
		});

		$(document).on('click', '.close-order-modal, .order-detail-modal', function (e) {
			if (e.target === this || $(this).hasClass('close-order-modal')) {
				$('.order-detail-modal').remove();
			}
		});
	}

	if (window.location.pathname.toLowerCase().indexOf('checkout.html') !== -1) {
		var checkoutCart = getCart();
		var checkoutSubtotal = checkoutCart.reduce(function (sum, item) {
			return sum + item.price * item.qty;
		}, 0);
		var checkoutItemCount = checkoutCart.reduce(function (sum, item) {
			return sum + item.qty;
		}, 0);
		var delivery = checkoutSubtotal > 0 ? 200 : 0;

		$('#checkout-item-count').text(checkoutItemCount + (checkoutItemCount === 1 ? ' item' : ' items'));
		$('#checkout-cart-amount').text(formatPrice(checkoutSubtotal));
		$('#checkout-delivery').text(formatPrice(delivery));
		$('#checkout-total').text(formatPrice(checkoutSubtotal + delivery));

		var profile = getAccountProfile();
		$('#fname').val(profile.fname || '');
		$('#lname').val(profile.lname || '');
		$('#email').val(profile.email || '');
		$('#address').val(profile.address || '');
		$('#mobile').val(profile.mobile || '');

		$('input[name="payment"]').on('change', function () {
			var method = $(this).val();
			var $details = $('.payment-details');
			if (method === 'Telebirr') {
				$details.text('Use your registered Telebirr account and confirm the payment reference with EMAKO support.').removeAttr('hidden');
			} else if (method === 'Bank Transfer') {
				$details.text('Bank transfer instructions will be provided after order confirmation.').removeAttr('hidden');
			} else {
				$details.attr('hidden', true).text('');
			}
		});

		$('.checkout-page .checkout-form').on('submit', function (e) {
			e.preventDefault();
			if (getCart().length === 0) {
				showToast('Your cart is empty');
				window.location.href = 'cart.html';
				return;
			}

			if (!this.checkValidity()) {
				this.reportValidity();
				return;
			}

			var payment = $('input[name="payment"]:checked').val();
			var orderRef = 'EMK-' + Date.now().toString().slice(-8);
			var order = {
				ref: orderRef,
				date: new Date().toISOString(),
				payment: payment,
				total: checkoutSubtotal + delivery,
				items: getCart()
			};
			var orders = [];
			try {
				orders = JSON.parse(localStorage.getItem('emakoOrders')) || [];
			} catch (error) {
				orders = [];
			}
			orders.unshift(order);
			localStorage.setItem('emakoOrders', JSON.stringify(orders));
			localStorage.setItem(CART_KEY, JSON.stringify([]));

			$('<div class="order-confirmation-modal" role="dialog" aria-modal="true">' +
				'<div class="modal-card">' +
					'<div class="confirmation-mark">✓</div>' +
					'<h3>Order confirmed</h3>' +
					'<p>Your reference is <strong>' + orderRef + '</strong>. Payment: ' + escapeHtml(payment) + '.</p>' +
					'<a href="orders.html">View my orders</a>' +
				'</div>' +
			'</div>').appendTo('body');
			renderAll();
		});
	}

	if (window.location.pathname.toLowerCase().indexOf('contact.html') !== -1) {
		var profile = getAccountProfile();
		$('#fname').val(profile.fname || '');
		$('#lname').val(profile.lname || '');
		$('#email').val(profile.email || '');

		$('#contact-form').on('submit', function (e) {
			e.preventDefault();
			var form = this;
			var $status = $('#contact-status');
			$status.removeClass('error');

			if (!form.checkValidity()) {
				form.reportValidity();
				$status.addClass('error').text('Please complete the required fields.');
				return;
			}

			var message = {
				name: $('#fname').val().trim() + ' ' + $('#lname').val().trim(),
				email: $('#email').val().trim(),
				topic: $('#topic').val(),
				message: $('#message').val().trim(),
				date: new Date().toISOString()
			};

			var messages = [];
			try {
				messages = JSON.parse(localStorage.getItem('emakoMessages')) || [];
			} catch (error) {
				messages = [];
			}
			messages.unshift(message);
			localStorage.setItem('emakoMessages', JSON.stringify(messages));

			$status.text('Message sent successfully. We will reply soon.');
			showToast('Message sent successfully');
			form.reset();
			$('#fname').val(profile.fname || '');
			$('#lname').val(profile.lname || '');
			$('#email').val(profile.email || '');
		});
	}

	if (window.location.pathname.toLowerCase().indexOf('shop.html') !== -1) {
		var $shopGrid = $('.shop-catalog .product-content');
		var $shopProducts = $shopGrid.find('.product');
		var activeCategory = 'all';
		var rangeActive = false;
		var featuredProducts = $shopProducts.toArray();
		var querySearch = new URLSearchParams(window.location.search).get('search');
		if (querySearch) {
			$('#shop-search').val(querySearch);
		}

		function getProductPrice($product) {
			return cleanPrice($product.find('.product-detail p').first().text());
		}

		function applyShopFilters() {
			var search = ($('#shop-search').val() || '').toLowerCase().trim();
			var $range = $('#slider-range');
			var minPrice = 0;
			var maxPrice = 150000;
			if (rangeActive && $range.length && $range.hasClass('ui-slider')) {
				var values = $range.slider('values');
				minPrice = values[0];
				maxPrice = values[1];
			}

			var visibleCount = 0;
			$shopProducts.each(function () {
				var $product = $(this);
				var category = ($product.find('.product-detail h3').text() || '')
					.toLowerCase()
					.replace(/[\/]/g, ' ')
					.replace(/\s+/g, ' ')
					.trim();
				var name = ($product.find('.product-detail h2').text() || '').toLowerCase();
				var price = getProductPrice($product);
				var categoryMatch = activeCategory === 'all' ||
					category.indexOf(activeCategory) !== -1 ||
					(activeCategory === 'glasses' && category.indexOf('glasses') !== -1);
				var searchMatch = !search || (name + ' ' + category).indexOf(search) !== -1;
				var priceMatch = price >= minPrice && price <= maxPrice;
				var visible = categoryMatch && searchMatch && priceMatch;
				$product.toggle(visible);
				if (visible) visibleCount++;
			});

			var sort = $('#shop-sort').val();
			var sorted = $shopProducts.toArray();
			if (sort === 'featured') {
				sorted = featuredProducts;
			} else if (sort === 'price-low') {
				sorted.sort(function (a, b) {
					return getProductPrice($(a)) - getProductPrice($(b));
				});
			} else if (sort === 'price-high') {
				sorted.sort(function (a, b) {
					return getProductPrice($(b)) - getProductPrice($(a));
				});
			} else if (sort === 'name') {
				sorted.sort(function (a, b) {
					var aName = $(a).find('h2').text();
					var bName = $(b).find('h2').text();
					return aName.localeCompare(bName);
				});
			}
			$shopGrid.append(sorted);

			$('#shop-result-count').text(visibleCount + (visibleCount === 1 ? ' product' : ' products'));
			$('.shop-empty').toggle(visibleCount === 0);
			$('.load-more').toggle(visibleCount > 0);
		}

		$('.shop-category').on('click', function (e) {
			e.preventDefault();
			activeCategory = $(this).attr('data-category');
			$('.shop-category').removeClass('active');
			$(this).addClass('active');
			applyShopFilters();
		});

		$('#shop-search').on('input', applyShopFilters);
		$('#shop-sort').on('change', applyShopFilters);
		$('#slider-range').on('slide slidechange', function () {
			rangeActive = true;
			applyShopFilters();
		});
		$('.shop-reset').on('click', function () {
			activeCategory = 'all';
			$('.shop-category').removeClass('active');
			$('.shop-category[data-category="all"]').addClass('active');
			$('#shop-search').val('');
			$('#shop-sort').val('featured');
			if ($('#slider-range').hasClass('ui-slider')) {
				$('#slider-range').slider('values', [1000, 150000]);
			}
			rangeActive = false;
			applyShopFilters();
		});

		$('.load-more a').on('click', function (e) {
			e.preventDefault();
			showToast('You have seen all available products');
		});

		applyShopFilters();
	}

	if (window.location.pathname.toLowerCase().indexOf('product.html') !== -1) {
		$('.small-img a').on('click', function (e) {
			e.preventDefault();
			e.stopImmediatePropagation();
			var image = $(this).attr('href');
			$('.larg-img img').fadeOut(100, function () {
				$(this).attr('src', image).fadeIn(100);
			});
			$('.small-img a').removeClass('active');
			$(this).addClass('active');
		});

		$('.product-qty-minus').on('click', function () {
			var $input = $('.cart-number');
			$input.val(clampQty(parseInt($input.val(), 10) - 1));
		});

		$('.product-qty-plus').on('click', function () {
			var $input = $('.cart-number');
			$input.val(clampQty(parseInt($input.val(), 10) + 1));
		});

		var wishlistKey = 'emakoWishlist';
		function getWishlist() {
			try {
				var items = JSON.parse(localStorage.getItem(wishlistKey));
				return Array.isArray(items) ? items : [];
			} catch (error) {
				return [];
			}
		}

		var productName = $('.product-name h2').text().trim();
		var wishlist = getWishlist();
		if (wishlist.indexOf(productName) !== -1) {
			$('.wishlist').prop('checked', true);
		}

		$('.wishlist').on('change', function () {
			var items = getWishlist();
			if (this.checked) {
				if (items.indexOf(productName) === -1) {
					items.push(productName);
				}
				showToast(productName + ' added to wishlist');
			} else {
				items = items.filter(function (name) {
					return name !== productName;
				});
				showToast(productName + ' removed from wishlist');
			}
			localStorage.setItem(wishlistKey, JSON.stringify(items));
		});

		$('.product-share').on('click', function (e) {
			e.preventDefault();
			var network = $(this).attr('data-network');
			var url = window.location.href;
			var title = $('.product-name h2').text().trim() || 'EMAKO product';
			if (network === 'Telegram') {
				window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title), '_blank', 'noopener,noreferrer');
			} else if (network === 'Facebook') {
				window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank', 'noopener,noreferrer');
			} else if (network === 'Github') {
				window.open('https://github.com/adugnahirpo4-hue', '_blank', 'noopener,noreferrer');
			} else if (navigator.share) {
				navigator.share({ title: title, url: url }).catch(function () {});
			} else {
				if (navigator.clipboard) {
					navigator.clipboard.writeText(url).then(function () {
						showToast('Product link copied');
					});
				} else {
					showToast('Sharing is available from your browser menu');
				}
			}
		});
	}

	$('.mobile-menu-btn').on('click', function () {
		$('header nav').toggleClass('open');
		$(this).find('span').toggleClass('active');
	});

	$(window).on('resize', function () {
		if ($(window).width() > 768) {
			$('nav ul').show();
			$('header nav').removeClass('open');
		}
	});

	$('.search-bar form').on('submit', function (e) {
		e.preventDefault();
		var term = $.trim($(this).find('[name="search"]').val());
		if (term) {
			window.location.href = 'shop.html?search=' + encodeURIComponent(term);
		} else {
			window.location.href = 'shop.html';
		}
	});

	$('.subscribe form').on('submit', function (e) {
		e.preventDefault();
		var $input = $(this).find('input[name="subscribe"]');
		var email = $.trim($input.val());
		if (!email) {
			showToast('Enter your email address');
			$input.trigger('focus');
			return;
		}
		if ($input[0].checkValidity && !$input[0].checkValidity()) {
			showToast('Enter a valid email address');
			$input.trigger('focus');
			return;
		}
		var subscriptions = [];
		try {
			subscriptions = JSON.parse(localStorage.getItem('emakoSubscriptions')) || [];
		} catch (error) {}
		subscriptions = subscriptions.filter(function (item) {
			return item !== email;
		});
		subscriptions.push(email);
		localStorage.setItem('emakoSubscriptions', JSON.stringify(subscriptions));
		showToast('Subscription confirmed');
		$input.val('');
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
