document.addEventListener('DOMContentLoaded', function () {
	var path = window.location.pathname.toLowerCase();

	function toast(message) {
		document.querySelectorAll('.admin-toast').forEach(function (item) {
			item.remove();
		});
		var element = document.createElement('div');
		element.className = 'admin-toast';
		element.textContent = message;
		document.body.appendChild(element);
		setTimeout(function () {
			element.remove();
		}, 2200);
	}

	function escapeHtml(value) {
		var element = document.createElement('div');
		element.textContent = value == null ? '' : String(value);
		return element.innerHTML;
	}

	var mobileButton = document.querySelector('.mobile-menu-btn');
	var nav = document.querySelector('header nav');
	if (mobileButton && nav) {
		mobileButton.addEventListener('click', function () {
			nav.classList.toggle('open');
		});
	}

	document.querySelectorAll('.dropdown-menu a').forEach(function (link) {
		var label = link.textContent.trim();
		if (label === 'My Account') {
			link.href = '../account.html';
		} else if (label === 'Settings') {
			link.href = 'users.html';
		} else if (label === 'Logout') {
			link.href = '../index.html';
			link.addEventListener('click', function (event) {
				if (!window.confirm('Log out of the EMAKO admin panel?')) {
					event.preventDefault();
				}
			});
		}
	});

	document.querySelectorAll('footer #copyright-year').forEach(function (element) {
		element.textContent = 'Copyright ' + new Date().getFullYear() + ' - All Rights Reserved';
	});

	document.querySelectorAll('main .content-detail table').forEach(function (table) {
		var parent = table.closest('.content-detail');
		if (!parent || parent.querySelector('.admin-toolbar')) return;

		var toolbar = document.createElement('div');
		toolbar.className = 'admin-toolbar';
		toolbar.innerHTML =
			'<input class="admin-search" type="search" placeholder="Search table">' +
			'<select class="admin-filter" aria-label="Filter table"><option value="all">All records</option></select>';
		parent.insertBefore(toolbar, table);

		var search = toolbar.querySelector('.admin-search');
		search.addEventListener('input', function () {
			var term = search.value.toLowerCase();
			table.querySelectorAll('tbody tr').forEach(function (row) {
				row.hidden = row.textContent.toLowerCase().indexOf(term) === -1;
			});
		});
	});

	document.querySelectorAll('main table tbody tr').forEach(function (row) {
		row.querySelectorAll('td').forEach(function (cell) {
			var text = cell.textContent.trim();
			if (text === 'Edit') {
				cell.innerHTML = '<button type="button" class="admin-action-link admin-edit">Edit</button>';
			} else if (text === 'Delete') {
				cell.innerHTML = '<button type="button" class="admin-delete">Delete</button>';
			} else if (text === 'View') {
				cell.innerHTML = '<button type="button" class="admin-action-link admin-view">View</button>';
			} else if (text === 'Pending' || text === 'Confirmed' || text === 'Completed') {
				cell.innerHTML = '<span class="admin-status ' + text.toLowerCase() + '">' + escapeHtml(text) + '</span>';
			}
		});
	});

	document.querySelectorAll('.admin-delete').forEach(function (button) {
		button.addEventListener('click', function () {
			var row = button.closest('tr');
			if (row && window.confirm('Delete this record?')) {
				row.remove();
				toast('Record deleted');
			}
		});
	});

	function closeModal() {
		var modal = document.querySelector('.admin-modal');
		if (modal) modal.remove();
	}

	document.querySelectorAll('.admin-view').forEach(function (button) {
		button.addEventListener('click', function () {
			var row = button.closest('tr');
			var cells = row ? Array.from(row.cells) : [];
			var modal = document.createElement('div');
			modal.className = 'admin-modal';
			modal.innerHTML =
				'<div class="admin-modal-card">' +
					'<h3>Record details</h3>' +
					'<dl class="admin-modal-grid"></dl>' +
					'<button type="button" class="admin-action-link admin-modal-close">Close</button>' +
				'</div>';
			var table = row.closest('table');
			var headers = Array.from(table.querySelectorAll('thead th')).slice(0, cells.length);
			var grid = modal.querySelector('.admin-modal-grid');
			headers.forEach(function (header, index) {
				grid.innerHTML += '<dt>' + escapeHtml(header.textContent) + '</dt><dd>' + escapeHtml(cells[index].textContent.trim()) + '</dd>';
			});
			document.body.appendChild(modal);
			modal.querySelector('.admin-modal-close').addEventListener('click', closeModal);
			modal.addEventListener('click', function (event) {
				if (event.target === modal) closeModal();
			});
		});
	});

	if (path.indexOf('/product.html') !== -1) {
		var form = document.querySelector('.content-form form');
		if (form) {
			form.addEventListener('submit', function (event) {
				event.preventDefault();
				var name = form.elements.pname.value.trim();
				var price = form.elements.price.value.trim();
				var category = form.elements.category.value;
				if (!name || !price || category.indexOf('Select') !== -1) {
					toast('Complete the product details');
					return;
				}
				var tbody = document.querySelector('.content-detail tbody');
				var row = tbody.insertRow();
				row.innerHTML =
					'<td>' + escapeHtml(name) + '</td>' +
					'<td>' + escapeHtml(price) + '</td>' +
					'<td>' + escapeHtml(category) + '</td>' +
					'<td><button type="button" class="admin-action-link admin-edit">Edit</button></td>' +
					'<td><button type="button" class="admin-delete">Delete</button></td>';
				row.querySelector('.admin-delete').addEventListener('click', function () {
					row.remove();
					toast('Product deleted');
				});
				form.reset();
				toast('Product added');
			});
		}
	}

	if (path.indexOf('/category.html') !== -1) {
		var form = document.querySelector('.content-form form');
		if (form) {
			form.addEventListener('submit', function (event) {
				event.preventDefault();
				var name = form.elements.cat_name.value.trim();
				var type = form.elements.cat_type.value;
				if (!name || !type) {
					toast('Complete the category details');
					return;
				}
				var tbody = document.querySelector('.content-detail tbody');
				var row = tbody.insertRow();
				row.innerHTML =
					'<td>' + escapeHtml(name) + '</td>' +
					'<td>' + escapeHtml(type === 'men' ? 'Men' : 'Women') + '</td>' +
					'<td><button type="button" class="admin-action-link admin-edit">Edit</button></td>' +
					'<td><button type="button" class="admin-delete">Delete</button></td>';
				row.querySelector('.admin-delete').addEventListener('click', function () {
					row.remove();
					toast('Category deleted');
				});
				form.reset();
				toast('Category added');
			});
		}
	}

	if (path.indexOf('/stock.html') !== -1) {
		var form = document.querySelector('.content-form form');
		if (form) {
			form.addEventListener('submit', function (event) {
				event.preventDefault();
				var product = form.elements.pname.value;
				var quantity = parseInt(form.elements.pqty.value, 10);
				if (!product || product.indexOf('Select') !== -1 || !quantity || quantity < 1) {
					toast('Enter a valid stock quantity');
					return;
				}
				var tbody = document.querySelector('.content-detail tbody');
				var row = Array.from(tbody.rows).find(function (item) {
					return item.cells[0].textContent === product;
				});
				if (row) {
					row.cells[2].textContent = String(parseInt(row.cells[2].textContent, 10) + quantity);
					row.cells[4].textContent = String(parseInt(row.cells[2].textContent, 10) - parseInt(row.cells[3].textContent, 10));
				} else {
					row = tbody.insertRow();
					row.innerHTML =
						'<td>' + escapeHtml(product) + '</td>' +
						'<td>General</td>' +
						'<td>' + quantity + '</td>' +
						'<td>0</td>' +
						'<td>' + quantity + '</td>';
				}
				form.reset();
				toast('Stock updated');
			});
		}
	}

	if (path.indexOf('/index.html') !== -1 || path.endsWith('/admin/') || path.endsWith('/admin')) {
		var dashboard = document.querySelector('.dashboard');
		if (dashboard) {
			dashboard.insertAdjacentHTML('afterbegin',
				'<div class="admin-dashboard-heading"><div><span>EMAKO management</span><h3>Dashboard</h3></div><p id="admin-date"></p></div>' +
				'<div class="admin-metrics"><article><span>Orders</span><strong>12</strong></article><article><span>Pending</span><strong>5</strong></article><article><span>Products</span><strong>8</strong></article><article><span>Low stock</span><strong>2</strong></article></div>');
			var oldHeading = dashboard.querySelector(':scope > h3');
			if (oldHeading) oldHeading.remove();
			var date = document.getElementById('admin-date');
			if (date) date.textContent = new Date().toLocaleDateString(undefined, {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'});
		}
	}
});
