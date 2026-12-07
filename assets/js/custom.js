$(document).ready(function () {
	var CART_KEY = 'ecommerceCart';
	var MAX_QTY = 10;
	var PUBLIC_API_BASE = 'https://dummyjson.com';
	var PRODUCT_FIELDS = 'id,title,description,category,price,rating,stock,brand,thumbnail,images';
	var currentApiProduct = null;
	var catalogProductById = Object.create(null);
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

	function formatPrice(price, currency) {
		if (currency === 'USD') {
			return 'USD $' + Number(price).toLocaleString('en-US', {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2
			});
		}
		return 'ETB ' + Number(price).toLocaleString('en-US');
	}

	function formatCurrencyTotals(totals) {
		var currencies = Object.keys(totals);
		if (!currencies.length) {
			return formatPrice(0);
		}
		return currencies.map(function (currency) {
			return formatPrice(totals[currency], currency);
		}).join(' / ');
	}

	function getCartTotals(cart) {
		return cart.reduce(function (totals, item) {
			var currency = item.currency || 'ETB';
			totals[currency] = (totals[currency] || 0) + item.price * item.qty;
			return totals;
		}, {});
	}

	function requestCatalog(path) {
		return fetch(PUBLIC_API_BASE + path, {
			headers: { Accept: 'application/json' }
		}).then(function (response) {
			if (!response.ok) {
				throw new Error('The public product catalog returned HTTP ' + response.status + '.');
			}
			return response.json();
		});
	}

	function safeProductImage(value) {
		try {
			var url = new URL(value);
			return url.protocol === 'https:' ? url.href : '';
		} catch (error) {
			return '';
		}
	}

	function normalizeCatalogProduct(product) {
		var id = Number(product && product.id);
		var price = Number(product && product.price);
		var image = safeProductImage(product && (product.thumbnail || (product.images && product.images[0])));
		if (!Number.isInteger(id) || id < 1 || !product.title || !Number.isFinite(price) || !image) {
			throw new Error('The public catalog returned incomplete product data.');
		}
		return {
			id: id,
			title: String(product.title),
			description: String(product.description || ''),
			category: String(product.category || 'General'),
			price: price,
			rating: Number(product.rating) || 0,
			stock: Number(product.stock) || 0,
			brand: String(product.brand || ''),
			thumbnail: image,
			images: Array.isArray(product.images)
				? product.images.map(safeProductImage).filter(Boolean)
				: [image]
		};
	}

	function normalizeCatalogList(data) {
		if (!data || !Array.isArray(data.products) || !Number.isFinite(Number(data.total))) {
			throw new Error('The public catalog returned an unexpected response.');
		}
		return {
			products: data.products.map(normalizeCatalogProduct),
			total: Number(data.total)
		};
	}

	function renderProductCards($grid, products) {
		var cards = products.map(function (product) {
			catalogProductById[product.id] = product;
			var title = escapeHtml(product.title);
			var category = escapeHtml(product.category.replace(/-/g, ' '));
			var image = escapeHtml(product.thumbnail);
			var productUrl = 'product.html?id=' + product.id;
			var availability = product.stock > 0 ? 'Add to Cart' : 'Out of Stock';
			return '<div class="product" data-product-id="' + product.id + '">' +
				'<a href="' + productUrl + '" aria-label="View ' + title + '">' +
					'<img src="' + image + '" alt="' + title + '" loading="lazy" decoding="async">' +
				'</a>' +
				'<div class="product-detail">' +
					'<h3>' + category + '</h3>' +
					'<h2>' + title + '</h2>' +
					'<p class="product-rating"><i class="bi bi-star-fill" aria-hidden="true"></i> ' + product.rating.toFixed(1) + '</p>' +
					'<p class="product-price-label">' + formatPrice(product.price, 'USD') + '</p>' +
					'<a href="#" class="api-add-to-cart' + (product.stock > 0 ? '' : ' is-out-of-stock') +
						'" data-product-id="' + product.id + '"' + (product.stock > 0 ? '' : ' aria-disabled="true"') +
						'>' + availability + '</a>' +
				'</div>' +
			'</div>';
		}).join('');
		$grid.html(cards);
	}

	function setCatalogStatus($target, message, isError, retry) {
		var $status = $('<div>', {
			class: 'catalog-message' + (isError ? ' catalog-message-error' : ''),
			role: isError ? 'alert' : 'status'
		});
		if (isError) {
			$status.append('<i class="bi bi-cloud-exclamation" aria-hidden="true"></i>');
		} else {
			$status.append('<span class="catalog-spinner" aria-hidden="true"></span>');
		}
		$status.append($('<p>').text(message));
		if (retry) {
			$('<button>', { type: 'button', class: 'catalog-retry', text: 'Try again' })
				.on('click', retry)
				.appendTo($status);
		}
		$target.empty().append($status);
	}

	function markCatalogLive($section) {
		$section.find('.catalog-live-badge').remove();
		var $heading = $section.find('.product-section-heading h3').first();
		if (!$heading.length) {
			$heading = $section.find('.shop-toolbar h2').first();
		}
		$heading.after(
			'<span class="catalog-live-badge"><i class="bi bi-broadcast" aria-hidden="true"></i> Public sample catalog - USD</span>'
		);
	}

	function initializeHomeCatalog() {
		var $sections = $('.slider').length ? $('.new-product-section').slice(0, 2) : $();
		var $grids = $sections.find('.product-content');
		if (!$grids.length) {
			return;
		}

		function loadProducts() {
			$grids.each(function () {
				var $grid = $(this);
				$grid.attr('aria-busy', 'true');
				setCatalogStatus($grid, 'Loading products from the public catalog...', false);
			});
			requestCatalog('/products?limit=12&select=' + PRODUCT_FIELDS)
				.then(function (data) {
					var products = normalizeCatalogList(data).products;
					if (!products.length) {
						throw new Error('The public catalog did not return any products.');
					}
					renderProductCards($grids.eq(0), products.slice(0, 8));
					renderProductCards($grids.eq(1), products.slice(8, 12));
					$grids.attr('aria-busy', 'false');
					$sections.each(function () {
						markCatalogLive($(this));
					});
				})
				.catch(function (error) {
					console.error('Unable to load homepage products:', error);
					$grids.each(function () {
						var $grid = $(this);
						$grid.attr('aria-busy', 'false');
						setCatalogStatus($grid, 'We could not reach the public catalog. Check your connection and try again.', true, loadProducts);
					});
				});
		}

		loadProducts();
	}

	initializeHomeCatalog();

	function addToCart(item) {
		var cart = getCart();
		var existing = cart.find(function (cartItem) {
			return item.id != null
				? String(cartItem.id) === String(item.id)
				: cartItem.name === item.name;
		});

		if (existing) {
			existing.qty = clampQty(existing.qty + item.qty);
		} else {
			cart.push({
				name: item.name,
				price: cleanPrice(item.price),
				qty: clampQty(item.qty),
				image: item.image || 'assets/images/product/img1.jpg',
				id: item.id,
				currency: item.currency || 'ETB'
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
				'<td class="center">' + formatPrice(item.price, item.currency) + '</td>' +
				'<td class="center">' +
					'<div class="cart-dropdown-qty">' +
						'<input type="number" class="cart-qty" value="' + item.qty + '" min="1" max="' + MAX_QTY + '" aria-label="Quantity">' +
						'<span class="cart-dropdown-qty-controls">' +
							'<button type="button" class="cart-dropdown-qty-increase" aria-label="Increase quantity"' +
								(item.qty >= MAX_QTY ? ' disabled' : '') + '>&uarr;</button>' +
							'<button type="button" class="cart-dropdown-qty-decrease" aria-label="Decrease quantity"' +
								(item.qty <= 1 ? ' disabled' : '') + '>&darr;</button>' +
						'</span>' +
					'</div>' +
				'</td>' +
				'<td class="center">' + formatPrice(item.price * item.qty, item.currency) +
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
				'<td class="center">' + formatPrice(item.price, item.currency) + '</td>' +
				'<td class="center">' +
					'<div class="qty">' +
						'<div class="prev">-</div>' +
						'<input type="number" class="cart-number" value="' + item.qty + '" min="1" max="' + MAX_QTY + '">' +
						'<div class="next">+</div>' +
					'</div>' +
				'</td>' +
				'<td class="center">' + formatPrice(item.price * item.qty, item.currency) + '</td>' +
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
		var totals = getCartTotals(cart);

		$('#cart-product-count').text(cart.length);
		$('#cart-item-count').text(itemCount);
		$('#cart-subtotal').text(formatCurrencyTotals(totals));
		$('#cart-total').text(formatCurrencyTotals(totals));
	}

	function getDeliveryTotals(cart) {
		var totals = {};
		var hasLocalCurrency = cart.some(function (item) {
			return (item.currency || 'ETB') === 'ETB';
		});
		if (hasLocalCurrency) {
			totals.ETB = 200;
		}
		return totals;
	}

	function renderAll() {
		renderCartBadge();
		renderCartDropdown();
		renderCartPage();
	}

	var ACCOUNT_KEY = 'emakoAccountProfile';
	var ACCOUNT_PROFILES_KEY = 'emakoAccountProfiles';
	var ACCOUNT_USERS_KEY = 'emakoAccountUsers';
	var ACCOUNT_SESSION_KEY = 'emakoAccountSession';

	function getDefaultAccountProfile(email) {
		return {
			fname: '',
			lname: '',
			email: email || '',
			cname: '',
			country: '',
			city: '',
			address: '',
			tel: '',
			mobile: '',
			image: 'assets/images/product/img5.jpg'
		};
	}

	function getAccountProfile(email) {
		email = email || localStorage.getItem(ACCOUNT_SESSION_KEY) || '';
		if (!email) {
			return getDefaultAccountProfile('');
		}

		var normalizedEmail = email.toLowerCase();
		var profiles = JSON.parse(localStorage.getItem(ACCOUNT_PROFILES_KEY) || '{}');
		var profile = profiles[normalizedEmail];

		if (!profile) {
			var savedProfile = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null');
			if (savedProfile && savedProfile.email && savedProfile.email.toLowerCase() === normalizedEmail) {
				profile = savedProfile;
			}
		}
		return $.extend({}, getDefaultAccountProfile(email), profile || {}, { email: email });
	}

	function saveAccountProfile(profile) {
		var profiles = JSON.parse(localStorage.getItem(ACCOUNT_PROFILES_KEY) || '{}');
		profiles[profile.email.toLowerCase()] = profile;
		localStorage.setItem(ACCOUNT_PROFILES_KEY, JSON.stringify(profiles));
	}

	function getAccountUsers() {
		var users = JSON.parse(localStorage.getItem(ACCOUNT_USERS_KEY) || '{}');
		if (!users || typeof users !== 'object' || Array.isArray(users)) {
			throw new Error('Saved account credentials are not in the expected format.');
		}
		return users;
	}

	function bytesToHex(bytes) {
		return Array.prototype.map.call(new Uint8Array(bytes), function (byte) {
			return byte.toString(16).padStart(2, '0');
		}).join('');
	}

	function hexToBytes(hex) {
		if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) {
			throw new Error('Saved password data is invalid.');
		}
		var bytes = new Uint8Array(hex.length / 2);
		for (var i = 0; i < bytes.length; i++) {
			bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
		}
		return bytes;
	}

	function derivePasswordHash(password, salt) {
		if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === 'undefined') {
			return Promise.reject(new Error('Web Crypto is unavailable.'));
		}
		return Promise.resolve().then(function () {
			var passwordBytes = new TextEncoder().encode(password);
			return window.crypto.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveBits']);
		})
			.then(function (key) {
				return window.crypto.subtle.deriveBits({
					name: 'PBKDF2',
					salt: salt,
					iterations: 210000,
					hash: 'SHA-256'
				}, key, 256);
			})
			.then(bytesToHex);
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

	if (window.location.pathname.toLowerCase().indexOf('account.html') !== -1) {
		function showLoginError(message) {
			$('#account-login-error').text(message).prop('hidden', false);
		}

		function showSignupError(message) {
			$('#account-signup-error').text(message).prop('hidden', false);
		}

		function showAccount(profile) {
			applyAccountProfile(profile);
			$('#account-login-status').text('Signed in as ' + profile.email + '.');
			$('.account-login').prop('hidden', true);
			$('.account-page').prop('hidden', false);
		}

		function showLogin() {
			$('.account-page').prop('hidden', true);
			$('.account-login').prop('hidden', false);
			setAuthMode('signin');
		}

		function setAuthMode(mode) {
			var isSignup = mode === 'signup';
			$('.account-login-form').prop('hidden', isSignup);
			$('.account-signup-form').prop('hidden', !isSignup);
			$('#show-signin').attr('aria-pressed', String(!isSignup));
			$('#show-signup').attr('aria-pressed', String(isSignup));
			$('#account-login-error, #account-signup-error').prop('hidden', true).text('');
		}

		$('#show-signin').on('click', function () {
			setAuthMode('signin');
		});
		$('#show-signup').on('click', function () {
			setAuthMode('signup');
		});

		var activeEmail = localStorage.getItem(ACCOUNT_SESSION_KEY);
		if (activeEmail) {
			try {
				if (getAccountUsers()[activeEmail.toLowerCase()]) {
					showAccount(getAccountProfile(activeEmail));
				} else {
					localStorage.removeItem(ACCOUNT_SESSION_KEY);
					showLogin();
				}
			} catch (error) {
				localStorage.removeItem(ACCOUNT_SESSION_KEY);
				showLogin();
				showLoginError('Saved account data could not be read. Please check this browser’s storage and try again.');
			}
		} else {
			showLogin();
		}

		$('.account-login-form').on('submit', function (e) {
			e.preventDefault();
			if (!this.checkValidity()) {
				this.reportValidity();
				return;
			}

			$('#account-login-error').prop('hidden', true).text('');
			var email = $('#login-email').val().trim().toLowerCase();
			var password = $('#login-password').val();
			var user;
			try {
				user = getAccountUsers()[email];
			} catch (error) {
				showLoginError('Saved account data could not be read. Please check this browser’s storage and try again.');
				return;
			}
			if (!user) {
				showLoginError('No account was found for this email. Please sign up first.');
				return;
			}

			var $submit = $(this).find('button[type="submit"]').prop('disabled', true);
			Promise.resolve()
				.then(function () {
					return derivePasswordHash(password, hexToBytes(user.salt));
				})
				.then(function (passwordHash) {
					if (passwordHash !== user.passwordHash) {
						showLoginError('The email or password is incorrect.');
						return;
					}
					var profile = getAccountProfile(email);
					localStorage.setItem(ACCOUNT_SESSION_KEY, email);
					showAccount(profile);
				})
				.catch(function () {
					showLoginError('Sign in could not be completed. Check browser support and try again.');
				})
				.then(function () {
					$submit.prop('disabled', false);
				});
		});

		$('.account-signup-form').on('submit', function (e) {
			e.preventDefault();
			if (!this.checkValidity()) {
				this.reportValidity();
				return;
			}

			$('#account-signup-error').prop('hidden', true).text('');
			var email = $('#signup-email').val().trim().toLowerCase();
			var password = $('#signup-password').val();
			if (password !== $('#signup-password-confirm').val()) {
				showSignupError('Passwords do not match.');
				return;
			}

			var users;
			try {
				users = getAccountUsers();
			} catch (error) {
				showSignupError('Saved account data could not be read. Please check this browser’s storage and try again.');
				return;
			}
			if (users[email]) {
				showSignupError('An account already exists for this email. Please sign in instead.');
				return;
			}

			var $submit = $(this).find('button[type="submit"]').prop('disabled', true);
			var salt;
			try {
				salt = window.crypto.getRandomValues(new Uint8Array(16));
			} catch (error) {
				$submit.prop('disabled', false);
				showSignupError('Secure password hashing is unavailable in this browser.');
				return;
			}
			derivePasswordHash(password, salt)
				.then(function (passwordHash) {
					var profile = getAccountProfile(email);
					profile.fname = $('#signup-fname').val().trim();
					profile.lname = $('#signup-lname').val().trim();
					users[email] = {
						salt: bytesToHex(salt),
						passwordHash: passwordHash
					};
					saveAccountProfile(profile);
					localStorage.setItem(ACCOUNT_USERS_KEY, JSON.stringify(users));
					localStorage.setItem(ACCOUNT_SESSION_KEY, email);
					showAccount(profile);
				})
				.catch(function () {
					showSignupError('Account creation could not be completed. Check browser support and storage, then try again.');
				})
				.then(function () {
					$submit.prop('disabled', false);
				});
		});

		$('.account-detail .checkout-form').on('submit', function (e) {
			e.preventDefault();
			var form = this;
			if (!localStorage.getItem(ACCOUNT_SESSION_KEY)) {
				showLogin();
				return;
			}
			if (!form.checkValidity()) {
				form.reportValidity();
				return;
			}

			var profile = {};
			$(form).serializeArray().forEach(function (field) {
				profile[field.name] = field.value.trim();
			});
			var activeAccountEmail = localStorage.getItem(ACCOUNT_SESSION_KEY);
			if (profile.email.toLowerCase() !== activeAccountEmail.toLowerCase()) {
				$('.account-form-status').not('#account-login-status').remove();
				$('<p class="account-form-status error">Your sign-in email cannot be changed here.</p>').insertAfter($(form));
				return;
			}
			profile.image = getAccountProfile(activeAccountEmail).image;
			try {
				saveAccountProfile(profile);
				localStorage.setItem(ACCOUNT_SESSION_KEY, profile.email);
			} catch (error) {
				$('.account-form-status').remove();
				$('<p class="account-form-status error">Your profile could not be saved in this browser.</p>').insertAfter($(form));
				return;
			}
			applyAccountProfile(profile);
			$('#account-login-status').text('Signed in as ' + profile.email + '.');

			$('.account-form-status').not('#account-login-status').remove();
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
				try {
					var profile = getAccountProfile(localStorage.getItem(ACCOUNT_SESSION_KEY));
					profile.image = reader.result;
					saveAccountProfile(profile);
					applyAccountProfile(profile);
					showToast('Profile photo updated');
				} catch (error) {
					showToast('The selected photo is too large');
				}
			};
			reader.readAsDataURL(file);
		});

		$('.profile > ul a').filter(function () {
			return $(this).text().toLowerCase().indexOf('logout') !== -1;
		}).attr('href', '#').on('click', function (e) {
			e.preventDefault();
			if (window.confirm('Log out of your EMAKO account?')) {
				localStorage.removeItem(ACCOUNT_SESSION_KEY);
				$('.account-login-form').trigger('reset');
				$('.account-signup-form').trigger('reset');
				$('#account-login-error').prop('hidden', true).text('');
				$('#account-signup-error').prop('hidden', true).text('');
				showLogin();
			}
		});
	}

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
		var orderEmail = localStorage.getItem(ACCOUNT_SESSION_KEY);
		var $ordersPage = $('.account-page');
		var $ordersLogin = $('.orders-login');

		if (!orderEmail) {
			$ordersPage.prop('hidden', true);
			$ordersLogin.prop('hidden', false);
		} else {
			try {
				var accountProfile = getAccountProfile(orderEmail);
				$('#orders-profile-name').text((accountProfile.fname + ' ' + accountProfile.lname).trim());
				$('#orders-profile-email').text(accountProfile.email);
				$('#orders-profile-image').attr('src', accountProfile.image || 'assets/images/product/img5.jpg');

				var savedOrders = JSON.parse(localStorage.getItem('emakoOrders') || '[]');
				if (!Array.isArray(savedOrders)) {
					throw new Error('Saved orders are not in the expected format.');
				}
				var accountOrders = savedOrders.filter(function (order) {
					return order.email && order.email.toLowerCase() === orderEmail.toLowerCase();
				});
				accountOrders.forEach(function (order) {
					var date = new Date(order.date);
					var dateText = isNaN(date.getTime()) ? 'Recent order' : date.toLocaleDateString();
					var amount = order.totalByCurrency
						? formatCurrencyTotals(order.totalByCurrency)
						: formatPrice(order.total || 0, order.currency);
					$('.order-detail table tbody').append(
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
				$('#orders-empty-state').prop('hidden', accountOrders.length > 0);
				$ordersLogin.prop('hidden', true);
				$ordersPage.prop('hidden', false);
			} catch (error) {
				$ordersLogin.find('.orders-login-message').text('Your account orders could not be loaded. Please try again or return to your account.');
				$ordersLogin.prop('hidden', false);
				$ordersPage.prop('hidden', true);
			}
		}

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
						'<dt>Amount</dt><dd>' + escapeHtml($(values[2]).text()) + '</dd>' +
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

		$('.profile > ul a').filter(function () {
			return $(this).text().toLowerCase().indexOf('logout') !== -1;
		}).attr('href', '#').on('click', function (e) {
			e.preventDefault();
			if (window.confirm('Log out of your EMAKO account?')) {
				localStorage.removeItem(ACCOUNT_SESSION_KEY);
				window.location.href = 'account.html';
			}
		});
	}

	if (window.location.pathname.toLowerCase().indexOf('checkout.html') !== -1) {
		var checkoutCart = getCart();
		var checkoutSubtotal = getCartTotals(checkoutCart);
		var deliveryTotals = getDeliveryTotals(checkoutCart);
		var checkoutTotal = Object.assign({}, checkoutSubtotal);
		Object.keys(deliveryTotals).forEach(function (currency) {
			checkoutTotal[currency] = (checkoutTotal[currency] || 0) + deliveryTotals[currency];
		});
		var checkoutCurrencies = Object.keys(checkoutTotal);
		var checkoutItemCount = checkoutCart.reduce(function (sum, item) {
			return sum + item.qty;
		}, 0);
		var deliveryLabel = Object.keys(deliveryTotals).length
			? formatCurrencyTotals(deliveryTotals)
			: (checkoutCart.length ? 'Not priced for USD catalog items' : formatPrice(0));
		if (checkoutSubtotal.USD && deliveryTotals.ETB) {
			deliveryLabel = 'USD delivery not priced; ' + formatCurrencyTotals(deliveryTotals);
		}

		$('#checkout-item-count').text(checkoutItemCount + (checkoutItemCount === 1 ? ' item' : ' items'));
		$('#checkout-cart-amount').text(formatCurrencyTotals(checkoutSubtotal));
		$('#checkout-delivery').text(deliveryLabel);
		$('#checkout-total').text(formatCurrencyTotals(checkoutTotal));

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
				email: (localStorage.getItem(ACCOUNT_SESSION_KEY) || $('#email').val().trim()).toLowerCase(),
				payment: payment,
				total: checkoutCurrencies.length === 1 ? checkoutTotal[checkoutCurrencies[0]] : 0,
				currency: checkoutCurrencies.length === 1 ? checkoutCurrencies[0] : 'MIXED',
				totalByCurrency: checkoutTotal,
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
		var $categoryList = $('.shop .sidebar-widget').first().find('ul');
		var $categoryStatus = $('#shop-category-status');
		var shopProducts = [];
		var shopTotal = 0;
		var shopSkip = 0;
		var shopPageSize = 24;
		var shopRequest = 0;
		var shopLoading = false;
		var activeCategory = 'all';
		var activeSearch = new URLSearchParams(window.location.search).get('search') || '';
		var rangeActive = false;
		var searchTimer = null;
		var $shopStatus = $('#shop-api-status');
		$('#shop-search').val(activeSearch);

		function renderShopCategories(categories) {
			var links = ['<li><a href="#" class="shop-category active" data-category="all">All products</a></li>'];
			categories.forEach(function (category) {
				if (!category || !category.slug || !category.name) {
					return;
				}
				links.push(
					'<li><a href="#" class="shop-category" data-category="' +
					escapeHtml(category.slug) + '">' + escapeHtml(category.name) + '</a></li>'
				);
			});
			$categoryList.html(links.join(''));
			$categoryStatus.empty();
		}

		function updatePriceRange() {
			var maxPrice = Math.max.apply(null, shopProducts.map(function (product) {
				return product.price;
			}).concat([100]));
			maxPrice = Math.ceil(maxPrice);
			var $range = $('#slider-range');
			if ($range.length && $range.hasClass('ui-slider')) {
				$range.slider('option', 'max', maxPrice);
				if (!rangeActive) {
					$range.slider('values', [0, maxPrice]);
					rangeActive = false;
				}
			}
			$('#amount').val('USD $0 - $' + maxPrice.toLocaleString('en-US'));
		}

		function applyShopFilters() {
			var search = activeSearch.toLowerCase().trim();
			var minPrice = 0;
			var maxPrice = Infinity;
			if (rangeActive && $('#slider-range').hasClass('ui-slider')) {
				var values = $('#slider-range').slider('values');
				minPrice = values[0];
				maxPrice = values[1];
			}

			var filtered = shopProducts.filter(function (product) {
				var categoryMatch = activeCategory === 'all' || product.category === activeCategory;
				var searchMatch = !search ||
					(product.title + ' ' + product.brand + ' ' + product.category).toLowerCase().indexOf(search) !== -1;
				return categoryMatch && searchMatch && product.price >= minPrice && product.price <= maxPrice;
			});
			var sort = $('#shop-sort').val();
			if (sort === 'price-low') {
				filtered.sort(function (a, b) { return a.price - b.price; });
			} else if (sort === 'price-high') {
				filtered.sort(function (a, b) { return b.price - a.price; });
			} else if (sort === 'name') {
				filtered.sort(function (a, b) { return a.title.localeCompare(b.title); });
			}
			renderProductCards($shopGrid, filtered);
			var countText = filtered.length + (filtered.length === 1 ? ' product' : ' products');
			if (shopSkip < shopTotal) {
				countText += ' shown of ' + shopTotal;
			}
			$('#shop-result-count').text(countText);
			$('.shop-empty').prop('hidden', filtered.length !== 0 || shopSkip < shopTotal);
			$('.load-more').toggle(shopSkip < shopTotal);
			$('.load-more a').text(shopSkip < shopTotal ? 'Load more products' : 'All products loaded');
		}

		function loadShopProducts(reset) {
			if (shopLoading && !reset) {
				return;
			}
			var requestId = ++shopRequest;
			if (reset) {
				shopSkip = 0;
				shopTotal = 0;
				shopProducts = [];
				rangeActive = false;
				$('.shop-empty').prop('hidden', true);
				$('.load-more').hide();
				$shopGrid.attr('aria-busy', 'true');
				setCatalogStatus($shopGrid, 'Loading products from the public catalog...', false);
			}
			shopLoading = true;
			$shopStatus.empty();
			var endpoint = activeCategory === 'all'
				? (activeSearch ? '/products/search?q=' + encodeURIComponent(activeSearch) : '/products')
				: '/products/category/' + encodeURIComponent(activeCategory);
			endpoint += (endpoint.indexOf('?') === -1 ? '?' : '&') +
				'limit=' + shopPageSize + '&skip=' + shopSkip + '&select=' + PRODUCT_FIELDS;

			requestCatalog(endpoint).then(function (data) {
				if (requestId !== shopRequest) {
					return;
				}
				var result = normalizeCatalogList(data);
				shopProducts = reset ? result.products : shopProducts.concat(result.products);
				shopTotal = result.total;
				shopSkip += result.products.length;
				shopLoading = false;
				$shopGrid.attr('aria-busy', 'false');
				updatePriceRange();
				applyShopFilters();
				markCatalogLive($('.shop-catalog'));
			}).catch(function (error) {
				if (requestId !== shopRequest) {
					return;
				}
				shopLoading = false;
				$shopGrid.attr('aria-busy', 'false');
				console.error('Unable to load shop products:', error);
				if (reset) {
					setCatalogStatus($shopGrid, 'We could not reach the public catalog. Check your connection and try again.', true, function () {
						loadShopProducts(true);
					});
				} else {
					setCatalogStatus($shopStatus, 'More products could not be loaded. Please try again.', true, function () {
						loadShopProducts(false);
					});
				}
			});
		}

		function loadShopCategories() {
			setCatalogStatus($categoryStatus, 'Loading categories...', false);
			requestCatalog('/products/categories').then(function (categories) {
				if (!Array.isArray(categories)) {
					throw new Error('The public catalog returned invalid product categories.');
				}
				renderShopCategories(categories);
			}).catch(function (error) {
				console.error('Unable to load product categories:', error);
				setCatalogStatus($categoryStatus, 'Categories could not be loaded.', true, loadShopCategories);
			});
		}
		loadShopCategories();

		$(document).on('click', '.shop-category', function (e) {
			e.preventDefault();
			activeCategory = $(this).attr('data-category') || 'all';
			$('.shop-category').removeClass('active');
			$(this).addClass('active');
			loadShopProducts(true);
		});

		$('#shop-search').on('input', function () {
			activeSearch = $(this).val().trim();
			window.clearTimeout(searchTimer);
			searchTimer = window.setTimeout(function () {
				loadShopProducts(true);
			}, 300);
		});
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
				$('#slider-range').slider('values', [0, $('#slider-range').slider('option', 'max')]);
			}
			rangeActive = false;
			loadShopProducts(true);
		});

		$('.load-more a').on('click', function (e) {
			e.preventDefault();
			loadShopProducts(false);
		});

		loadShopProducts(true);
	}

	if (window.location.pathname.toLowerCase().indexOf('product.html') !== -1) {
		var $productPage = $('.single-product');
		var $productStatus = $('#product-api-status');
		var $recommendations = $('.single-product').closest('main').find('.new-product-section').first();
		$productPage.hide();
		$('.product-long-description').hide();
		$recommendations.hide();
		setCatalogStatus($productStatus, 'Loading product details from the public catalog...', false);

		function renderProductDetails(product) {
			currentApiProduct = product;
			catalogProductById[product.id] = product;
			document.title = 'EMAKO | ' + product.title;
			$productStatus.empty();
			$productPage.show();
			$('.product-long-description').show();

			$('.product-name h2').text(product.title);
			$('.product-category-label').text(product.category.replace(/-/g, ' '));
			$('.product-price h3').text(formatPrice(product.price, 'USD'));
			$('.product-stock')
				.toggleClass('out-of-stock', product.stock < 1)
				.text(product.stock > 0 ? 'Sample API stock: ' + product.stock : 'No stock listed by sample API');
			$('.product-description p').text(product.description);
			$('.product-long-description p').first().text(product.description);
			$('.product-meta p').first().html('<b>Category:</b> ' + escapeHtml(product.category.replace(/-/g, ' ')));
			$('.larg-img img').attr({ src: product.thumbnail, alt: product.title });

			var images = product.images.length ? product.images.slice() : [product.thumbnail];
			if (images.indexOf(product.thumbnail) === -1) {
				images.unshift(product.thumbnail);
			}
			$('.small-img').html(images.slice(0, 5).map(function (image, index) {
				return '<a class="fancybox' + (index === 0 ? ' active' : '') + '" rel="group" href="' +
					escapeHtml(image) + '"><img src="' + escapeHtml(image) + '" alt="' +
					escapeHtml(product.title + ' image ' + (index + 1)) + '" loading="lazy"></a>';
			}).join(''));

			var $addButton = $('#cart-form input[type="submit"]');
			$addButton.prop('disabled', product.stock < 1);
			$('.breadcrumb ul li').last().text(product.title);

			var wishlist = getWishlist();
			productName = product.title;
			$('.wishlist').prop('checked', wishlist.indexOf(productName) !== -1);
		}

		function loadProductDetails() {
			var productId = Number(new URLSearchParams(window.location.search).get('id'));
			if (!Number.isInteger(productId) || productId < 1) {
				$('.breadcrumb ul li').last().text('Product details');
				$productPage.next('hr').hide();
				$('.product-long-description').next('hr').hide();
				$productStatus.empty().append(
					$('<div>', { class: 'catalog-message catalog-message-error', role: 'alert' })
						.append($('<i>', { class: 'bi bi-info-circle', 'aria-hidden': 'true' }))
						.append($('<p>').text('Choose a product from the public shop to view its details.'))
						.append($('<a>', { href: 'shop.html', text: 'Browse products' }))
				);
				$recommendations.hide();
				return;
			}

			$productStatus.empty();
			setCatalogStatus($productStatus, 'Loading product details from the public catalog...', false);
			requestCatalog('/products/' + productId + '?select=' + PRODUCT_FIELDS)
				.then(function (data) {
					var product = normalizeCatalogProduct(data);
					renderProductDetails(product);
					loadRecommendations(product);
				})
				.catch(function (error) {
					console.error('Unable to load product details:', error);
					setCatalogStatus($productStatus, 'This product could not be loaded from the public catalog.', true, loadProductDetails);
					$recommendations.hide();
				});
		}

		function loadRecommendations(product) {
			var $grid = $recommendations.find('.product-content');
			$recommendations.show();
			setCatalogStatus($grid, 'Finding products you may like...', false);
			requestCatalog('/products?limit=12&select=' + PRODUCT_FIELDS)
				.then(function (data) {
					var recommendations = normalizeCatalogList(data).products.filter(function (item) {
						return item.id !== product.id;
					}).slice(0, 4);
					if (!recommendations.length) {
						throw new Error('No recommendations are available.');
					}
					renderProductCards($grid, recommendations);
					markCatalogLive($recommendations);
				})
				.catch(function (error) {
					console.error('Unable to load product recommendations:', error);
					setCatalogStatus($grid, 'Recommended products could not be loaded.', true, function () {
						loadRecommendations(product);
					});
				});
		}

		$(document).on('click', '.small-img a', function (e) {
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

		loadProductDetails();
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
	$(document).on('click', '.api-add-to-cart', function (e) {
		e.preventDefault();
		var product = catalogProductById[Number($(this).attr('data-product-id'))];
		if (!product) {
			showToast('This product is no longer available. Reload the page and try again.');
			return;
		}
		if (product.stock < 1) {
			showToast('This product is currently out of stock.');
			return;
		}

		addToCart({
			id: product.id,
			name: product.title,
			price: product.price,
			currency: 'USD',
			qty: 1,
			image: product.thumbnail
		});
		var $button = $(this);
		$button.text('Added!').addClass('cart-added');
		setTimeout(function () {
			$button.text('Add to Cart').removeClass('cart-added');
		}, 1600);
	});

	$(document).on('click', '.product-detail > a:not(.api-add-to-cart)', function (e) {
		e.preventDefault();
		var $product = $(this).closest('.product');
		var name = $product.find('h2').first().text().trim();
		var price = $product.find('p').first().text();
		var image = $product.find('img').first().attr('src') || 'assets/images/product/img1.jpg';
		if (!name) {
			return;
		}
		addToCart({ name: name, price: cleanPrice(price), qty: 1, image: image });
	});

	/* Product detail page */
	$('#cart-form').on('submit', function (e) {
		e.preventDefault();
		var qty = clampQty($(this).find('.cart-number').val());
		addToCart({
			id: currentApiProduct ? currentApiProduct.id : undefined,
			name: $('.product-name h2').text().trim() || 'Product',
			price: currentApiProduct ? currentApiProduct.price : cleanPrice($('.product-price h3').text()),
			currency: currentApiProduct ? 'USD' : 'ETB',
			qty: qty,
			image: $('.larg-img img').attr('src') || 'assets/images/product/img1.jpg'
		});
	});

	/* Cart dropdown quantity and remove controls */
	$(document).on('change', '.cart-qty', function () {
		var name = $(this).closest('tr').find('td:eq(1)').text();
		setCartQty(name, $(this).val());
	});

	$(document).on('click', '.cart-dropdown-qty-increase, .cart-dropdown-qty-decrease', function () {
		var $row = $(this).closest('tr');
		var $input = $row.find('.cart-qty');
		var delta = $(this).hasClass('cart-dropdown-qty-increase') ? 1 : -1;
		var name = $row.find('td:eq(1)').text();
		setCartQty(name, clampQty($input.val()) + delta);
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
