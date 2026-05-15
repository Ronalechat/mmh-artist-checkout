<?php
/**
 * Plugin Name: MMH Events Checkout
 * Description: React-powered event booking checkout for MMH Artist. Replaces the legacy event purchase flow without depending on WooCommerce.
 * Version: 0.1.0
 * Author: MMH Artist
 * Text Domain: mmh-events-checkout
 */

if (!defined('ABSPATH')) {
    exit;
}

define('MMH_EVENTS_CHECKOUT_VERSION', '0.1.0');
define('MMH_EVENTS_CHECKOUT_PATH', plugin_dir_path(__FILE__));
define('MMH_EVENTS_CHECKOUT_URL', plugin_dir_url(__FILE__));

function mmh_events_checkout_register_assets() {
    $script_path = MMH_EVENTS_CHECKOUT_PATH . 'dist/index.js';
    $style_path = MMH_EVENTS_CHECKOUT_PATH . 'dist/index.css';

    wp_register_style(
        'mmh-events-checkout-fonts',
        'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,650;9..144,750&family=Spectral:wght@400;500;600&display=swap',
        array(),
        null
    );

    // TODO: Confirm final secondary Google Font with Miles before production launch.
    wp_register_style(
        'mmh-events-checkout',
        MMH_EVENTS_CHECKOUT_URL . 'dist/index.css',
        array('mmh-events-checkout-fonts'),
        file_exists($style_path) ? filemtime($style_path) : MMH_EVENTS_CHECKOUT_VERSION
    );

    wp_register_script(
        'mmh-events-checkout',
        MMH_EVENTS_CHECKOUT_URL . 'dist/index.js',
        array(),
        file_exists($script_path) ? filemtime($script_path) : MMH_EVENTS_CHECKOUT_VERSION,
        true
    );
}
add_action('wp_enqueue_scripts', 'mmh_events_checkout_register_assets');
add_action('admin_enqueue_scripts', 'mmh_events_checkout_register_assets');

function mmh_events_checkout_get_events() {
    return array(
        array(
            'id' => 'fantasy-life-drawing-2026-05-26',
            'wpEventId' => 'fantasy-life-drawing-2026-05-26',
            'title' => 'Costumed Fantasy Life Drawing Workshop',
            'eyebrow' => 'Fantasy life drawing',
            'description' => 'A relaxed figure drawing session with a costumed model, gentle structure, and room to follow your own line. Designed for curious beginners, returning drawers, and anyone who wants a more imaginative studio night.',
            'imageUrl' => 'https://picsum.photos/seed/mmh-fantasy-life-drawing/1400/1000',
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'date' => '26 May 2026',
            'time' => '6:30pm',
            'location' => 'MMH Artist',
            'capacity' => 30,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Costumed life model', 'Guided drawing prompts', 'Relaxed studio pace', 'Small group capacity'),
            'goodFor' => array('Beginners and returning artists', 'Fantasy, costume, and character drawing fans', 'A low-pressure creative night out'),
            'notes' => array('Bring your preferred sketchbook and dry materials.', 'Arrive 10 minutes early so the session can begin on time.', 'Use the notes field for access needs or anything Miles should know.'),
        ),
    );
}

function mmh_events_checkout_shortcode($atts) {
    $atts = shortcode_atts(
        array(
            'event_id' => 'fantasy-life-drawing-2026-05-26',
        ),
        $atts,
        'events_checkout'
    );

    $all_events = mmh_events_checkout_get_events();
    $selected_events = array_values(array_filter($all_events, function ($event) use ($atts) {
        return $event['wpEventId'] === $atts['event_id'];
    }));

    if (empty($selected_events)) {
        return '<p>Event checkout is not configured for this event.</p>';
    }

    mmh_events_checkout_enqueue_app($selected_events);

    return '<div id="events-root"></div>';
}
add_shortcode('events_checkout', 'mmh_events_checkout_shortcode');

function mmh_events_checkout_enqueue_app($events) {
    wp_enqueue_style('mmh-events-checkout-fonts');
    wp_enqueue_style('mmh-events-checkout');
    wp_enqueue_script('mmh-events-checkout');

    wp_localize_script(
        'mmh-events-checkout',
        'EventsCheckoutConfig',
        array(
            'supabaseUrl' => defined('MMH_SUPABASE_URL') ? MMH_SUPABASE_URL : 'https://boalhqbuwrcnkugmftfz.supabase.co',
            'supabaseAnonKey' => defined('MMH_SUPABASE_ANON_KEY') ? MMH_SUPABASE_ANON_KEY : '',
            'stripePublishableKey' => defined('MMH_STRIPE_PUBLISHABLE_KEY') ? MMH_STRIPE_PUBLISHABLE_KEY : 'pk_test_51TXCbORqBKHBM4KgnogtbTwehTPQ83PZ8toHA1OkCJQ3hltGRtlDhEWPILIhGTbM1sJA8zxdfxhSj5kS7i8v6XRa00Qj2leOcw',
            'functionsBaseUrl' => defined('MMH_SUPABASE_FUNCTIONS_BASE_URL') ? MMH_SUPABASE_FUNCTIONS_BASE_URL : 'https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1',
            'currency' => 'aud',
            'events' => $events,
        )
    );
}

function mmh_events_checkout_admin_menu() {
    add_menu_page(
        'Events Checkout',
        'Events Checkout',
        'manage_options',
        'mmh-events-checkout',
        'mmh_events_checkout_admin_page',
        'dashicons-tickets-alt',
        56
    );
}
add_action('admin_menu', 'mmh_events_checkout_admin_menu');

function mmh_events_checkout_admin_page() {
    mmh_events_checkout_enqueue_app(mmh_events_checkout_get_events());

    echo '<div class="wrap"><div id="events-dashboard-root"></div></div>';
}
