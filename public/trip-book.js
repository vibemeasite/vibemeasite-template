/**
 * BSA Phase 27 Area 7 (US-VMAS-TRAVEL-17, template v71) — paid trip booking
 * form on a priced trip's page. Loaded by components/TripPage.tsx only when
 * the trip has a price.
 *
 *   Book (hero button, or a #book link from the calendar) opens the form:
 *   lead traveller's name + email (+ optional phone), number of travellers,
 *   a name (+ optional email) for each other traveller, the total, then
 *   "Continue to payment" → /api/trips/book/book → the provider's hosted
 *   checkout (Square, or the demo confirm page).
 *
 * The email the customer books with becomes their trip registration: the
 * control plane adds it to the trip's participant list once the payment
 * webhook arrives (never from this page), so after paying they press Start
 * on this page and sign in with that email.
 */
( function () {
	if ( window.__vmsTripBookInit ) return;
	window.__vmsTripBookInit = true;

	var section = document.querySelector( '.vms-tripbook' );
	if ( ! section ) return;
	var inner = section.querySelector( '.vms-tripbook__inner' );
	var trip = section.getAttribute( 'data-trip' ) || '';
	var lang = section.getAttribute( 'data-lang' ) || 'en';
	var T = {};
	var price = null;
	try { T = JSON.parse( section.getAttribute( 'data-i18n' ) || '{}' ); } catch ( e ) {}
	try { price = JSON.parse( section.getAttribute( 'data-price' ) || 'null' ); } catch ( e ) {}
	if ( ! price ) return;

	var config = null; // { bookable, soldOut, seatsLeft, maxTravellers }
	var built = false;
	var els = {};

	function fmt( s, vars ) {
		return String( s || '' ).replace( /\{(\w+)\}/g, function ( m, k ) { return vars && vars[ k ] != null ? vars[ k ] : m; } );
	}
	function money( cents ) {
		try {
			return new Intl.NumberFormat( lang, { style: 'currency', currency: price.currency } ).format( cents / 100 );
		} catch ( e ) {
			return ( cents / 100 ).toFixed( 2 ) + ' ' + price.currency;
		}
	}
	function amounts( seats ) {
		var per = price.priceBasis === 'per_person' ? seats : 1;
		var total = price.priceCents * per;
		var now = price.depositCents ? Math.min( total, price.depositCents * per ) : total;
		return { total: total, now: now };
	}
	function el( tag, cls, text ) {
		var n = document.createElement( tag );
		if ( cls ) n.className = cls;
		if ( text != null ) n.textContent = text;
		return n;
	}
	function field( labelText, input, hint ) {
		var wrap = el( 'label', 'vms-tripbook__field' );
		wrap.appendChild( el( 'span', 'vms-tripbook__label', labelText ) );
		wrap.appendChild( input );
		if ( hint ) wrap.appendChild( el( 'span', 'vms-tripbook__hint', hint ) );
		return wrap;
	}
	function input( type, name, autocomplete, required ) {
		var i = document.createElement( 'input' );
		i.type = type;
		i.name = name;
		if ( autocomplete ) i.autocomplete = autocomplete;
		if ( required ) i.required = true;
		i.className = 'vms-tripbook__input';
		return i;
	}

	function post( action, body ) {
		return fetch( '/api/trips/book/' + action, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify( body ),
		} ).then( function ( r ) {
			return r.json().catch( function () { return { ok: false }; } );
		} );
	}

	// ── Seats / sold out ────────────────────────────────────────────────────
	function applyConfig() {
		var seatsEl = document.querySelector( '[data-trip-seats]' );
		var bookBtn = document.querySelector( '[data-trip-book]' );
		if ( ! config ) return;
		if ( seatsEl && config.seatsLeft != null && ! config.soldOut ) {
			seatsEl.textContent = ' · ' + fmt( T.seatsLeft, { n: config.seatsLeft } );
			seatsEl.hidden = false;
		}
		if ( config.soldOut || ! config.bookable ) {
			if ( bookBtn ) {
				var badge = el( 'span', 'vms-trip__soldout', T.soldOut );
				bookBtn.parentNode.replaceChild( badge, bookBtn );
			}
			section.hidden = true;
		}
	}

	// ── Form ────────────────────────────────────────────────────────────────
	function build() {
		if ( built ) return;
		built = true;
		var max = Math.max( 1, ( config && config.maxTravellers ) || 10 );

		var form = el( 'form', 'vms-tripbook__form' );
		form.noValidate = true;
		form.appendChild( el( 'h2', 'vms-tripbook__title', T.formTitle ) );

		var priceLine = el( 'p', 'vms-tripbook__priceline' );
		priceLine.textContent = money( price.priceCents ) + ' ' + ( price.priceBasis === 'per_booking' ? T.perBooking : T.perPerson );
		form.appendChild( priceLine );
		if ( price.depositCents ) form.appendChild( el( 'p', 'vms-tripbook__note', fmt( T.depositNote, { amount: money( price.depositCents ) } ) ) );

		els.name = input( 'text', 'name', 'name', true );
		els.email = input( 'email', 'email', 'email', true );
		els.phone = input( 'tel', 'phone', 'tel', false );
		form.appendChild( field( T.leadName, els.name ) );
		form.appendChild( field( T.leadEmail, els.email, T.emailHint ) );
		form.appendChild( field( T.phone, els.phone ) );

		els.count = document.createElement( 'select' );
		els.count.className = 'vms-tripbook__input vms-tripbook__count';
		for ( var n = 1; n <= max; n++ ) {
			var o = document.createElement( 'option' );
			o.value = String( n );
			o.textContent = String( n );
			els.count.appendChild( o );
		}
		form.appendChild( field( T.travellers, els.count ) );

		els.others = el( 'div', 'vms-tripbook__others' );
		form.appendChild( els.others );

		els.summary = el( 'div', 'vms-tripbook__summary' );
		form.appendChild( els.summary );

		els.error = el( 'p', 'vms-tripbook__error' );
		els.error.setAttribute( 'role', 'alert' );
		els.error.hidden = true;
		form.appendChild( els.error );

		var actions = el( 'div', 'vms-tripbook__actions' );
		els.pay = el( 'button', 'vms-tripbook__pay', T.pay );
		els.pay.type = 'submit';
		var cancel = el( 'button', 'vms-tripbook__cancel', T.cancel );
		cancel.type = 'button';
		cancel.addEventListener( 'click', close );
		actions.appendChild( els.pay );
		actions.appendChild( cancel );
		form.appendChild( actions );
		form.appendChild( el( 'p', 'vms-tripbook__secure', T.secure ) );

		els.count.addEventListener( 'change', renderOthers );
		form.addEventListener( 'submit', submit );
		inner.appendChild( form );
		renderOthers();
	}

	function renderOthers() {
		var seats = parseInt( els.count.value, 10 ) || 1;
		var keep = [];
		var rows = els.others.querySelectorAll( '.vms-tripbook__other' );
		for ( var i = 0; i < rows.length; i++ ) {
			keep.push( { name: rows[ i ].querySelector( '[name=oname]' ).value, email: rows[ i ].querySelector( '[name=oemail]' ).value } );
		}
		els.others.textContent = '';
		for ( var n = 2; n <= seats; n++ ) {
			var row = el( 'fieldset', 'vms-tripbook__other' );
			row.appendChild( el( 'legend', 'vms-tripbook__legend', fmt( T.traveller, { n: n } ) ) );
			var nm = input( 'text', 'oname', 'off', true );
			var em = input( 'email', 'oemail', 'off', false );
			var prev = keep[ n - 2 ];
			if ( prev ) { nm.value = prev.name; em.value = prev.email; }
			row.appendChild( field( T.name, nm ) );
			row.appendChild( field( T.optionalEmail, em, n === 2 ? T.otherEmailHint : null ) );
			els.others.appendChild( row );
		}
		var a = amounts( seats );
		els.summary.textContent = '';
		var tot = el( 'p', 'vms-tripbook__total' );
		tot.appendChild( el( 'span', null, T.total + ': ' ) );
		tot.appendChild( el( 'strong', null, money( a.total ) ) );
		els.summary.appendChild( tot );
		if ( a.now < a.total ) {
			var now = el( 'p', 'vms-tripbook__total' );
			now.appendChild( el( 'span', null, T.payNow + ': ' ) );
			now.appendChild( el( 'strong', null, money( a.now ) ) );
			els.summary.appendChild( now );
		}
	}

	var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	var ERR = { name: 'errName', email: 'errEmail', traveller: 'errTraveller', sold_out: 'errSoldOut', seats: 'errSeats', closed: 'errClosed', payments: 'errPayments', rate: 'errRate' };

	function showError( key ) {
		els.error.textContent = T[ key ] || T.errGeneric;
		els.error.hidden = false;
	}

	function submit( ev ) {
		ev.preventDefault();
		els.error.hidden = true;
		var name = els.name.value.trim();
		var email = els.email.value.trim();
		if ( ! name ) { els.name.focus(); return showError( 'errName' ); }
		if ( ! EMAIL_RE.test( email ) ) { els.email.focus(); return showError( 'errEmail' ); }
		var others = [];
		var rows = els.others.querySelectorAll( '.vms-tripbook__other' );
		for ( var i = 0; i < rows.length; i++ ) {
			var on = rows[ i ].querySelector( '[name=oname]' ).value.trim();
			var oe = rows[ i ].querySelector( '[name=oemail]' ).value.trim();
			if ( ! on || ( oe && ! EMAIL_RE.test( oe ) ) ) { return showError( 'errTraveller' ); }
			others.push( { name: on, email: oe || null } );
		}
		els.pay.disabled = true;
		els.pay.textContent = T.paying;
		post( 'book', { trip: trip, lang: lang, lead: { name: name, email: email, phone: els.phone.value.trim() || null }, others: others } )
			.then( function ( r ) {
				if ( r && r.ok && r.checkoutUrl ) {
					window.location.href = r.checkoutUrl;
					return;
				}
				els.pay.disabled = false;
				els.pay.textContent = T.pay;
				showError( ( r && ERR[ r.code ] ) || 'errGeneric' );
				if ( r && ( r.code === 'sold_out' || r.code === 'seats' ) ) loadConfig();
			} )
			.catch( function () {
				els.pay.disabled = false;
				els.pay.textContent = T.pay;
				showError( 'errGeneric' );
			} );
	}

	function open() {
		if ( config && ( config.soldOut || ! config.bookable ) ) return;
		build();
		section.hidden = false;
		section.scrollIntoView( { behavior: 'smooth', block: 'start' } );
		setTimeout( function () { if ( els.name ) els.name.focus( { preventScroll: true } ); }, 350 );
	}
	function close() {
		section.hidden = true;
		if ( window.location.hash === '#book' ) history.replaceState( null, '', window.location.pathname + window.location.search );
	}

	function loadConfig() {
		return post( 'config', { trip: trip } ).then( function ( r ) {
			if ( r && r.ok ) {
				config = r;
				applyConfig();
			}
		} ).catch( function () {} );
	}

	document.addEventListener( 'click', function ( ev ) {
		var a = ev.target && ev.target.closest && ev.target.closest( '[data-trip-book], a[href="#book"]' );
		if ( ! a ) return;
		ev.preventDefault();
		if ( window.location.hash !== '#book' ) history.replaceState( null, '', '#book' );
		open();
	} );
	window.addEventListener( 'hashchange', function () { if ( window.location.hash === '#book' ) open(); } );

	loadConfig().then( function () {
		if ( window.location.hash === '#book' ) open();
	} );
} )();
