$(document).ready(function(){
	
	/* Initialize FancyBox for product images */
	$('.fancybox').fancybox({
		openEffect  : 'none',
		closeEffect : 'none',
		prevEffect : 'none',
		nextEffect : 'none',
		closeBtn  : false,
		helpers : {
			title : {
				type : 'inside'
			},
			buttons	: {}
		},
		afterLoad : function() {
			this.title = 'Image ' + (this.index + 1) + ' of ' + this.group.length + (this.title ? ' - ' + this.title : '');
		}
	});

	/* Initialize BX Slider for hero section */
	$('.slider').bxSlider({
		mode: 'horizontal',
		auto: true,
		pause: 4000,
		pager: true,
		controls: true,
		autoControls: false,
		stopAutoOnClick: true
	});

	/* Mobile Menu Toggle */
	$('.mobile-menu-btn').on('click', function() {
		$('nav ul').slideToggle();
		$(this).find('span').toggleClass('active');
	});

	/* Search Bar mobile */
	$(window).on('resize', function() {
		if ($(window).width() > 768) {
			$('nav ul').show();
		}
	});

	/* Cart Quantity Controls */
	$('.prev').on("click", function(){
		var prev = $(this).closest('.qty').find("input").val();
		if (prev == 1) {
			$(this).closest('.qty').find("input").val('1');
		}else{
			var prevVal = prev - 1;
			$(this).closest('.qty').find("input").val(prevVal);
		}  		
	});
	
	$('.next').on("click", function(){
		var next = $(this).closest('.qty').find("input").val();
		if (next == 10) {
			$(this).closest('.qty').find("input").val('10');
		}else{
			var nextVal = ++next;
			$(this).closest('.qty').find("input").val(nextVal);
		}  		
	});

	/* Form Interactions - Shipping Method Toggle */
	$('input[type="radio"][name="payment"]').change(function(){
		if ($(this).val() == 'easypaisa') {
			$('#easypaisaText').css('display', 'block');
		} else {
			$('#easypaisaText').css('display', 'none');
		}
	});

	/* Smooth Scroll for anchor links */
	$('a[href*="#"]:not([href="#"]') {
		$(function() {
			if (location.pathname.replace(/^\//,'') == this.pathname.replace(/^\//,'') && location.hostname == this.hostname) {
				var target = $(this.hash);
				target = target.length ? target : $('[name=' + this.hash.slice(1) + ']');
				if (target.length) {
					$('html, body').animate({
						scrollTop: target.offset().top - 20
					}, 500);
					return false;
				}
			}
		});
	}

	/* Add to Cart button animation */
	$('.product-detail a:contains("Add to Cart")').on('click', function(e) {
		e.preventDefault();
		$(this).text('Added!').css('background', '#4CAF50').css('color', 'white');
		setTimeout(function() {
			$(this).text('Add to Cart').css('background', '').css('color', '');
		}.bind(this), 2000);
	});

	/* Cart Management - Initialize cart from localStorage or create empty */
	function initCart() {
		return JSON.parse(localStorage.getItem('ecommerceCart')) || [];
	}
	
	function saveCart(cart) {
		localStorage.setItem('ecommerceCart', JSON.stringify(cart));
	}

	/* Render cart count in header */
	function renderCartCount() {
		var cart = initCart();
		var count = cart.reduce((total, item) => total + item.qty, 0);
		$('.shop-icon .dropdown-menu.cart-item').find('tbody tr').each(function() {
			$(this).find('td.center:eq(3)').text(count);
		});
	}

	/* Add item to cart */
	function addToCart(productName, price, qty) {
		var cart = initCart();
		var existingItem = cart.find(item => item.name === productName);
		
		if (existingItem) {
			existingItem.qty += (qty || 1);
		} else {
			cart.push({ name: productName, price: price, qty: qty || 1 });
		}
		
		saveCart(cart);
		renderCartCount();
		showToast('Added ' + productName + ' to cart');
	}

	/* Show toast notification */
	function showToast(message) {
		$('<div class="toast">' + message + '</div>').css({
			position: 'fixed',
			bottom: '20px',
			right: '20px',
			background: '#4CAF50',
			color: 'white',
			padding: '15px 25px',
			borderRadius: '5px',
			zIndex: '9999',
			fontSize: '14px'
		}).appendTo('body');
		setTimeout(function() { $('.toast').remove(); }, 3000);
	}

	/* Remove item from cart */
	function removeFromCart(productName) {
		var cart = initCart().filter(item => item.name !== productName);
		saveCart(cart);
		renderCartCount();
		updateCartTable();
		showToast(productName + ' removed from cart');
	}

	/* Update cart table in dropdown */
	function updateCartTable() {
		var cart = initCart();
		var $table = $('.shop-icon .dropdown-menu.cart-item table tbody');
		$table.empty();
		
		if (cart.length === 0) {
			$table.html('<tr><td colspan="5" class="center">Cart is empty</td></tr>');
			return;
		}
		
		cart.forEach(function(item, index) {
			var total = item.price * item.qty;
			var row = '<tr>' +
				'<td><img src="assets/images/product/img1.jpg" width="50"></td>' +
				'<td>' + item.name + '</td>' +
				'<td class="center">' + item.price + '</td>' +
				'<td class="center"><input type="number" class="cart-qty" value="' + item.qty + '" min="1" max="10"></td>' +
				'<td class="center">' + total + '</td>' +
				'</tr>';
			$table.append(row);
		});
		
		// Re-attach quantity change handlers
		$('.cart-qty').on('change', function() {
			var newQty = $(this).val();
			var name = $(this).closest('tr').find('td:eq(1)').text();
			updateCartQty(name, newQty);
		});
	}

	/* Update cart item quantity */
	function updateCartQty(productName, newQty) {
		var cart = initCart();
		var item = cart.find(item => item.name === productName);
		if (item) {
			item.qty = parseInt(newQty) || 1;
			saveCart(cart);
			renderCartCount();
			updateCartTable();
		}
	}

	/* Render cart page table */
	function renderCartPage() {
		var cart = initCart();
		var $table = $('#cart-items-table');
		$table.empty();
		
		if (cart.length === 0) {
			$table.html('<tr><td colspan="6" class="center">Cart is empty</td></tr>');
			updateCartSummary();
			return;
		}
		
		cart.forEach(function(item, index) {
			var total = item.price * item.qty;
			var row = '<tr>' +
				'<td><img src="assets/images/product/img1.jpg" width="50"></td>' +
				'<td>' + item.name + '</td>' +
				'<td class="center">' + item.price + '</td>' +
				'<td class="center">' +
					'<div class="qty">' +
						'<div class="prev">-</div>' +
						<input type="number" class="cart-number" value="' + item.qty + '" min="1" max="10">' +
						'<div class="next">+</div>' +
					'</div>' +
				'</td>' +
				'<td class="center">' + total + '</td>' +
				'<td><a href="javascript:void(0)" class="remove-item">Remove</a></td>' +
				'</tr>';
			$table.append(row);
		});
		
		// Re-attach quantity change handlers for cart page
		$('.cart-number').on('change', function() {
			var newQty = $(this).val();
			var $row = $(this).closest('tr');
			var name = $row.find('td:eq(1)').text();
			updateCartQty(name, newQty);
		});
		
		// Re-attach remove handlers
		$('.remove-item').on('click', function(e) {
			e.preventDefault();
			var $row = $(this).closest('tr');
			var name = $row.find('td:eq(1)').text();
			removeFromCart(name);
		});
		
		updateCartSummary();
	}

	/* Update cart summary */
	function updateCartSummary() {
		var cart = initCart();
		var productCount = cart.length;
		var itemCount = cart.reduce((total, item) => total + item.qty, 0);
		var total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
		
		$('#cart-product-count').text(productCount);
		$('#cart-item-count').text(itemCount);
		$('#cart-total').text('Rs.' + total);
	}

	/* Initialize cart on page load */
	var cart = initCart();
	renderCartCount();
	updateCartTable();
	renderCartPage();

	/* Add to cart from product page */
	$('.product-detail .cart-number, .product-detail input[name="cartNumber"]').on('change', function() {
		var qty = $(this).val();
		var productName = $(this).closest('.product-detail').prev('h3').text() || 'Product';
		var price = $(this).closest('.product-detail').find('.product-price h3').text() || '0';
		addToCart(productName, price, qty);
	});

	/* Add to cart from "Add to Cart" links in product list */
	$('a:contains("Add to Cart")').on('click', function(e) {
		e.preventDefault();
		var $product = $(this).closest('.product');
		var productName = $product.find('h2').text();
		var price = $product.find('p').text().match(/Rs.[\s,0-9/-]+/)[0] || '0';
		addToCart(productName, price);
	});

	/* Remove item from cart dropdown */
	$('.shop-icon .dropdown-menu.cart-item table tbody').on('click', 'a[href*="remove"]', function(e) {
		e.preventDefault();
		var $row = $(this).closest('tr');
		var productName = $row.find('td:eq(1)').text();
		removeFromCart(productName);
	});

	/* Update quantity in cart dropdown */
	$('.cart-qty').on('change', function() {
		var newQty = $(this).val();
		var $row = $(this).closest('tr');
		var productName = $row.find('td:eq(1)').text();
		updateCartQty(productName, newQty);
	});

	/* Checkout button handler */
	$('.checkout-total a').on('click', function(e) {
		e.preventDefault();
		var cart = initCart();
		if (cart.length === 0) {
			alert('Your cart is empty');
			return;
		}
		var total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
		alert('Proceed to checkout. Total: Rs.' + total);
	});

});