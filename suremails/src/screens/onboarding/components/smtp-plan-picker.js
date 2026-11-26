import { useEffect, useState } from '@wordpress/element';
import { Skeleton, Text } from '@bsf/force-ui';
import { __ } from '@wordpress/i18n';
import { cn } from '@utils/utils';

// Compact single-line price for quarter-width cards; the modal's PriceBlock
// (text-4xl, superscript currency) wraps at this width.
const PlanPrice = ( { plan } ) => {
	const hasDiscount =
		plan.original_price &&
		parseFloat( plan.original_price ) > parseFloat( plan.price );
	const suffix = plan.isLifetime
		? __( 'one-time', 'suremails' )
		: plan.price_suffix;

	return (
		<div className="flex items-baseline gap-1 whitespace-nowrap">
			{ hasDiscount && (
				<span className="text-sm text-text-tertiary line-through">
					{ plan.currency }
					{ plan.original_price }
				</span>
			) }
			<span className="text-2xl font-bold leading-none text-text-primary">
				{ plan.currency }
				{ plan.price }
			</span>
			{ suffix && (
				<span className="text-sm text-text-tertiary">{ suffix }</span>
			) }
		</div>
	);
};

const PlanOption = ( { plan, isSelected, onSelect } ) => (
	<button
		type="button"
		role="radio"
		aria-checked={ isSelected }
		onClick={ () => onSelect( plan.id ) }
		className={ cn(
			'relative flex flex-col h-full text-left rounded-lg border border-solid p-4 transition-all cursor-pointer',
			isSelected
				? 'border-border-interactive ring-1 ring-border-interactive bg-alert-background-info'
				: 'border-border-subtle bg-background-primary hover:border-border-strong'
		) }
	>
		{ plan.recommended && (
			<span className="absolute -top-2.5 right-3 rounded-full bg-background-brand px-2 py-0.5 text-xs font-semibold text-text-inverse">
				{ __( 'Most popular', 'suremails' ) }
			</span>
		) }
		<div className="flex items-start justify-between gap-2">
			<Text
				as="span"
				size={ 14 }
				weight={ 600 }
				color="primary"
				className="truncate"
			>
				{ plan.name }
			</Text>
			<span
				className={ cn(
					'shrink-0 size-5 rounded-full border border-solid flex items-center justify-center',
					isSelected
						? 'border-border-interactive'
						: 'border-border-strong'
				) }
			>
				{ isSelected && (
					<span className="size-2.5 rounded-full bg-border-interactive" />
				) }
			</span>
		</div>
		<div className="mt-3">
			<PlanPrice plan={ plan } />
		</div>
		{ plan.email_label && (
			<Text
				as="p"
				size={ 13 }
				color="secondary"
				className="mt-2 whitespace-nowrap"
			>
				{ plan.email_label }
			</Text>
		) }
		{ plan.description && (
			<Text as="p" size={ 12 } color="tertiary" className="mt-auto pt-4">
				{ plan.description }
			</Text>
		) }
	</button>
);

const GRID_COLUMNS = {
	1: 'lg:grid-cols-1',
	2: 'lg:grid-cols-2',
	3: 'lg:grid-cols-3',
	4: 'lg:grid-cols-4',
};

const BillingToggle = ( { value, onChange } ) => {
	const options = [
		{ value: 'monthly', label: __( 'Monthly', 'suremails' ) },
		{ value: 'lifetime', label: __( 'One-time', 'suremails' ) },
	];

	return (
		<div
			role="tablist"
			aria-label={ __( 'Billing', 'suremails' ) }
			className="inline-flex rounded-md border border-solid border-border-subtle bg-background-primary p-0.5"
		>
			{ options.map( ( option ) => (
				<button
					key={ option.value }
					type="button"
					role="tab"
					aria-selected={ value === option.value }
					onClick={ () => onChange( option.value ) }
					className={ cn(
						'border-0 rounded px-3 py-1 text-xs font-semibold cursor-pointer transition-colors',
						value === option.value
							? 'bg-background-brand text-text-inverse'
							: 'bg-transparent text-text-secondary hover:text-text-primary'
					) }
				>
					{ option.label }
				</button>
			) ) }
		</div>
	);
};

const SmtpPlanPicker = ( {
	plans,
	lifetimePlans = [],
	selectedId,
	onSelect,
	isLoading,
} ) => {
	const allPlans = [ ...plans, ...lifetimePlans ];
	const selectedPlan = allPlans.find( ( plan ) => plan.id === selectedId );
	const [ billing, setBilling ] = useState(
		selectedPlan?.isLifetime ? 'lifetime' : 'monthly'
	);
	const visiblePlans = billing === 'lifetime' ? lifetimePlans : plans;

	// Plans can arrive after mount (e.g. a reload with a lifetime pack saved).
	useEffect( () => {
		if ( selectedPlan ) {
			setBilling( selectedPlan.isLifetime ? 'lifetime' : 'monthly' );
		}
	}, [ selectedPlan?.isLifetime ] );

	const handleBillingChange = ( value ) => {
		setBilling( value );
		const group = value === 'lifetime' ? lifetimePlans : plans;
		if ( group.some( ( plan ) => plan.id === selectedId ) ) {
			return;
		}
		const next = group.find( ( plan ) => plan.recommended ) ?? group[ 0 ];
		if ( next ) {
			onSelect( next.id );
		}
	};

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between gap-3 flex-wrap">
				<Text as="p" size={ 14 } weight={ 600 } color="primary">
					{ __(
						'How many emails will your site send?',
						'suremails'
					) }
				</Text>
				<div className="flex items-center gap-3">
					<Text as="span" size={ 12 } color="tertiary">
						{ billing === 'lifetime'
							? __(
									'Pay once, credits never expire',
									'suremails'
							  )
							: __( 'Change or cancel anytime', 'suremails' ) }
					</Text>
					{ ! isLoading && lifetimePlans.length > 0 && (
						<BillingToggle
							value={ billing }
							onChange={ handleBillingChange }
						/>
					) }
				</div>
			</div>

			{ isLoading ? (
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
					{ [ 0, 1, 2, 3 ].map( ( key ) => (
						<Skeleton
							key={ key }
							className="h-40 w-full rounded-lg"
						/>
					) ) }
				</div>
			) : (
				<div
					role="radiogroup"
					aria-label={ __( 'SMTP plan', 'suremails' ) }
					className={ cn(
						'grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2',
						GRID_COLUMNS[ Math.min( visiblePlans.length, 4 ) ]
					) }
				>
					{ visiblePlans.map( ( plan ) => (
						<PlanOption
							key={ plan.id }
							plan={ plan }
							isSelected={ plan.id === selectedId }
							onSelect={ onSelect }
						/>
					) ) }
				</div>
			) }
		</div>
	);
};

export default SmtpPlanPicker;
