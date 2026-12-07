/**
 * "Open in Claude / ChatGPT" launcher for Cellpy blocks. Host-page script,
 * not sandboxed block content: the block-validator forbids <script>, on*=
 * handlers and <form action>, so a block emits plain markup and this script
 * turns what the visitor typed into a pre-filled chat in a new tab. Only
 * included on pages whose block HTML contains `data-ai-launch` (see
 * components/SitePage.tsx).
 *
 * Block authoring contract:
 *   <div data-ai-launch-root>
 *     <textarea data-ai-input placeholder="e.g. Massage studio in Montréal"></textarea>
 *     <button type="button" data-ai-launch="claude"
 *       data-ai-prompt="Use VibeMeASite to build a website for my business: {text}">
 *       Build it in Claude
 *     </button>
 *   </div>
 *   - data-ai-launch="claude" | "chatgpt" : the target. Only these two are
 *     supported (fixed URLs, so a block can't turn this into an open redirect).
 *   - data-ai-prompt : prompt template; {text} is replaced by the typed text
 *     (appended after a space when the template has no {text}).
 *   - data-ai-input : the field read, looked up inside the nearest
 *     [data-ai-launch-root] (or the button's parent block).
 *   - Empty field: focuses it and sets data-ai-empty on it for styling.
 *   - Enter in a single-line <input data-ai-input> clicks the launch button.
 */
( function () {
	if ( window.__cellpyAiLaunchInit ) return;
	window.__cellpyAiLaunchInit = true;

	var TARGETS = {
		claude: 'https://claude.ai/new?q=',
		chatgpt: 'https://chatgpt.com/?q=',
	};
	var MAX_TEXT = 1500;

	function rootOf( el ) {
		return el.closest( '[data-ai-launch-root]' ) || el.parentElement || document;
	}

	function launch( btn ) {
		var base = TARGETS[ ( btn.getAttribute( 'data-ai-launch' ) || 'claude' ).toLowerCase() ];
		if ( ! base ) return;
		var input = rootOf( btn ).querySelector( '[data-ai-input]' );
		var text = input ? String( input.value || '' ).trim().slice( 0, MAX_TEXT ) : '';
		if ( input && ! text ) {
			input.setAttribute( 'data-ai-empty', '' );
			input.focus();
			return;
		}
		var tpl = btn.getAttribute( 'data-ai-prompt' ) || '{text}';
		var prompt = tpl.indexOf( '{text}' ) !== -1 ? tpl.split( '{text}' ).join( text ) : ( tpl + ' ' + text ).trim();
		var url = base + encodeURIComponent( prompt );
		if ( typeof window.gtag === 'function' ) {
			try {
				window.gtag( 'event', 'open_in_ai', { target: btn.getAttribute( 'data-ai-launch' ) || 'claude' } );
			} catch ( e ) {}
		}
		// window.open(..., 'noopener') always returns null, which would make a
		// blocked-popup fallback fire on every click — open plainly, then cut
		// the opener link by hand.
		var w = window.open( url, '_blank' );
		if ( w ) {
			try { w.opener = null; } catch ( e ) {}
		} else {
			window.location.href = url;
		}
	}

	document.addEventListener( 'click', function ( event ) {
		var btn = event.target.closest ? event.target.closest( '[data-ai-launch]' ) : null;
		if ( ! btn ) return;
		event.preventDefault();
		launch( btn );
	} );

	document.addEventListener( 'input', function ( event ) {
		var t = event.target;
		if ( t && t.hasAttribute && t.hasAttribute( 'data-ai-empty' ) && String( t.value ).trim() ) {
			t.removeAttribute( 'data-ai-empty' );
		}
	} );

	document.addEventListener( 'keydown', function ( event ) {
		var t = event.target;
		if ( event.key !== 'Enter' || ! t || t.tagName !== 'INPUT' || ! t.hasAttribute( 'data-ai-input' ) ) return;
		var btn = rootOf( t ).querySelector( '[data-ai-launch]' );
		if ( ! btn ) return;
		event.preventDefault();
		launch( btn );
	} );
} )();
