import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { getSureContactPlans } from '@api/surecontact';

export const FREE_PLAN_ID = 'free';

const formatEmailLabel = ( emailCount ) => {
	const count = String( emailCount || '' )
		.replace( /\s*emails?\s*$/i, '' )
		.trim();
	return count
		? sprintf(
				// translators: %s is the formatted monthly email count, e.g. 10,000.
				__( '%s emails/mo', 'suremails' ),
				count
		  )
		: '';
};

/**
 * SMTP plans for onboarding: SureContact's monthly plans, plus the one-time (lifetime) credit packs. Without a
 * connection the public pricing is used, whose checkout links aren't tied to
 * an account - only use those for display.
 *
 * @param {string} [connectionId] Saved SureContact connection, when one exists.
 * @return {Object} Query result plus `plans` (monthly) and `lifetimePlans`.
 */
export const useOnboardingPlans = ( connectionId ) => {
	const query = useQuery( {
		queryKey: [ 'surecontact-plans', connectionId ],
		queryFn: () => getSureContactPlans( connectionId ),
		staleTime: Infinity,
		refetchOnWindowFocus: false,
		retry: 1,
	} );

	const paidPlans = ( query.data?.plans ?? [] ).map( ( plan ) => ( {
		...plan,
		email_label: formatEmailLabel( plan.email_count ),
	} ) );

	const lifetimePlans = ( query.data?.credits?.items ?? [] ).map(
		( item ) => ( {
			...item,
			email_label: item.rate_text,
			recommended: Boolean( item.highlighted ),
			isLifetime: true,
		} )
	);

	return {
		...query,
		plans: paidPlans,
		lifetimePlans,
	};
};

export const getPlanCtaLabel = ( plan ) =>
	plan.isLifetime
		? sprintf(
				// translators: %1$s plan name, %2$s currency, %3$s price.
				__( 'Get %1$s - %2$s%3$s one-time', 'suremails' ),
				plan.name,
				plan.currency,
				plan.price
		  )
		: sprintf(
				// translators: %1$s plan name, %2$s currency, %3$s price, %4$s suffix like "/mo".
				__( 'Get %1$s - %2$s%3$s%4$s', 'suremails' ),
				plan.name,
				plan.currency,
				plan.price,
				plan.price_suffix || ''
		  );

/**
 * Open a blank tab while the click's user activation is still valid, so it can
 * be pointed at checkout after the async account + plan requests finish
 * (a window.open after an await is popup-blocked).
 *
 * @return {Window|null} The pending tab, or null if the browser blocked it.
 */
export const openPendingTab = () => {
	const tab = window.open( '', '_blank' );
	if ( tab ) {
		tab.opener = null;
		try {
			tab.document.title = __( 'Opening checkout…', 'suremails' );
			tab.document.body.textContent = __(
				'Opening checkout…',
				'suremails'
			);
		} catch ( error ) {
			// Ignore - the tab still works without a placeholder.
		}
	}
	return tab;
};

/**
 * Send a pending tab to checkout, or close it when there's nowhere to go.
 *
 * @param {Window|null} tab Tab from openPendingTab().
 * @param {string}      url Checkout URL.
 * @return {boolean}        Whether checkout was opened.
 */
export const sendTabToCheckout = ( tab, url ) => {
	if ( ! url ) {
		tab?.close();
		return false;
	}
	if ( tab && ! tab.closed ) {
		tab.location.href = url;
		return true;
	}
	return Boolean( window.open( url, '_blank', 'noopener,noreferrer' ) );
};
