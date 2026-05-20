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

function mmh_events_checkout_is_production_mode() {
    return defined('MMH_EVENTS_PRODUCTION_MODE') && MMH_EVENTS_PRODUCTION_MODE;
}

function mmh_events_checkout_allow_fallback_events() {
    return !mmh_events_checkout_is_production_mode()
        || (defined('MMH_EVENTS_ALLOW_FALLBACK_EVENTS') && MMH_EVENTS_ALLOW_FALLBACK_EVENTS);
}

function mmh_events_checkout_get_supabase_anon_key() {
    return defined('MMH_SUPABASE_ANON_KEY') ? MMH_SUPABASE_ANON_KEY : '';
}

function mmh_events_checkout_get_stripe_publishable_key() {
    return defined('MMH_STRIPE_PUBLISHABLE_KEY') ? MMH_STRIPE_PUBLISHABLE_KEY : '';
}

function mmh_events_checkout_get_runtime_config_warnings() {
    $warnings = array();

    if (mmh_events_checkout_get_supabase_url() === '') {
        $warnings[] = 'MMH_SUPABASE_URL is missing.';
    }

    if (mmh_events_checkout_get_supabase_anon_key() === '') {
        $warnings[] = 'MMH_SUPABASE_ANON_KEY is missing.';
    }

    if (mmh_events_checkout_get_supabase_functions_base_url() === '') {
        $warnings[] = 'MMH_SUPABASE_FUNCTIONS_BASE_URL is missing.';
    }

    if (mmh_events_checkout_get_stripe_publishable_key() === '') {
        $warnings[] = 'MMH_STRIPE_PUBLISHABLE_KEY is missing.';
    }

    return $warnings;
}

function mmh_events_checkout_register_assets() {
    $script_path = MMH_EVENTS_CHECKOUT_PATH . 'dist/index.js';
    $style_path = MMH_EVENTS_CHECKOUT_PATH . 'dist/index.css';

    wp_register_style(
        'mmh-events-checkout-fonts',
        'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,650;9..144,750&family=Outfit:wght@400;500;600;700;800&family=Spectral:wght@400;500;600&display=swap',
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

function mmh_events_checkout_register_content_types() {
    register_post_type('mmh_event', array(
        'labels' => array(
            'name' => 'MMH Events',
            'singular_name' => 'MMH Event',
            'add_new_item' => 'Add New Event',
            'edit_item' => 'Edit Event',
        ),
        'public' => true,
        'show_in_rest' => true,
        'menu_icon' => 'dashicons-calendar-alt',
        'supports' => array('title', 'editor', 'thumbnail', 'excerpt'),
        'has_archive' => 'events',
        'rewrite' => array('slug' => 'events', 'with_front' => false),
    ));

    register_taxonomy('mmh_event_category', 'mmh_event', array(
        'labels' => array(
            'name' => 'Event Categories',
            'singular_name' => 'Event Category',
        ),
        'public' => true,
        'show_in_rest' => true,
        'hierarchical' => true,
        'rewrite' => array('slug' => 'events/category', 'with_front' => false),
    ));

    add_rewrite_rule(
        '^events/category/([^/]+)/?$',
        'index.php?mmh_event_category=$matches[1]',
        'top'
    );
}
add_action('init', 'mmh_events_checkout_register_content_types');

function mmh_events_checkout_activate() {
    mmh_events_checkout_register_content_types();
    flush_rewrite_rules();
}
register_activation_hook(__FILE__, 'mmh_events_checkout_activate');

function mmh_events_checkout_deactivate() {
    flush_rewrite_rules();
}
register_deactivation_hook(__FILE__, 'mmh_events_checkout_deactivate');

function mmh_events_checkout_fallback_events() {
    return array(
        array(
            'id' => 'fantasy-life-drawing-2026-05-26',
            'wpEventId' => 'fantasy-life-drawing-2026-05-26',
            'title' => 'Costumed Fantasy Life Drawing Workshop',
            'eyebrow' => 'Fantasy life drawing',
            'categoryTitle' => 'Worldweaver Workshops',
            'categorySlug' => 'world-weaver-workshops',
            'categoryUrl' => '/events/category/world-weaver-workshops/',
            'description' => 'Join a fantasy-themed life drawing workshop in Sydney, guided by illustrator Miles Marcelo with costume, props, and narrative posing.',
            'sessionTitle' => 'Life Drawing with a Magical Twist!',
            'sessionDescription' => 'Life drawing has long been a foundational practice of classical art and is regarded as the best way to learn to draw the human form. However, most life drawing classes focus on static poses without intention or meaning. These are great for learning human anatomy, but what do they tell you about the character?' . "\n\n" . 'Teaming up with our talented life models, you will learn traditional life drawing techniques with a focus on capturing models with props, armour, and costumes in fantastical and story driven poses.',
            'teacherTitle' => 'A calm, inclusive space to explore imaginative drawing.',
            'teacherDescription' => 'Miles is a Sydney-based traditional illustrator with over 15 years of experience in drawing and painting. Inspired by fantasy and the natural world, he is especially interested in combining the mundane and the fantastical, and believes creation is something everyone is capable of.',
            'reviewsHeading' => 'From people who have drawn with Miles.',
            'reviewsIntro' => 'Life Drawing with a Magical Twist!',
            'imageUrl' => 'https://picsum.photos/seed/mmh-fantasy-life-drawing/1400/1000',
            'images' => array(
                'https://picsum.photos/seed/mmh-fantasy-life-drawing/1400/1000',
                'https://picsum.photos/seed/mmh-costume-model/1400/1000',
                'https://picsum.photos/seed/mmh-sketch-table/1400/1000',
                'https://picsum.photos/seed/mmh-studio-session/1400/1000',
            ),
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'dateIso' => '2026-05-26',
            'date' => '26 May 2026',
            'time' => '6:30pm',
            'location' => 'MMH Artist',
            'capacity' => 30,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Guidance through a fantasy-themed life drawing class with a costumed model', 'Figure drawing techniques for timed poses', 'Anatomy-focused drawing with props, armour, costumes, and materials', 'Practice posing characters to convey meaning and story'),
            'goodFor' => array('Complete beginners looking to learn', 'Professional artists keen to try new things', 'Fantasy, character, and narrative illustration fans'),
            'notes' => array('Bring paper and drawing materials. Some basic materials are available if needed.', 'Light refreshments, tea, and coffee are provided.', 'Use the notes field for access needs or anything Miles should know.'),
        ),
        array(
            'id' => 'enchanted-character-sketching-2026-05-31',
            'wpEventId' => 'enchanted-character-sketching-2026-05-31',
            'title' => 'Enchanted Character Sketching Afternoon',
            'eyebrow' => 'Character drawing',
            'categoryTitle' => 'Worldweaver Workshops',
            'categorySlug' => 'world-weaver-workshops',
            'categoryUrl' => '/events/category/world-weaver-workshops/',
            'description' => 'A gentle afternoon workshop for building fantasy characters from natural forms, costume details, and small story prompts.',
            'sessionTitle' => 'Build a character from line, texture, and a little folklore.',
            'sessionDescription' => 'This session starts with loose observational drawing, then moves into character design exercises inspired by leaves, bark, fabric, found objects, and imagined histories. It is designed as a quieter companion to the life drawing workshop: less anatomy-driven, more exploratory and illustrative.',
            'teacherTitle' => 'A small-group workshop for playful, thoughtful drawing.',
            'teacherDescription' => 'Miles brings the same calm, inclusive approach to character workshops, helping students connect practical drawing choices with atmosphere, personality, and story.',
            'reviewsHeading' => 'From the broader MMH Artist community.',
            'reviewsIntro' => 'The reviews below are from Miles’ wider workshop practice. They offer a sense of the kind of room he tries to create: calm, imaginative, welcoming, and open to all skill levels.',
            'imageUrl' => 'https://picsum.photos/seed/mmh-enchanted-character/1400/1000',
            'images' => array(
                'https://picsum.photos/seed/mmh-enchanted-character/1400/1000',
                'https://picsum.photos/seed/mmh-woodland-sketches/1400/1000',
                'https://picsum.photos/seed/mmh-character-notes/1400/1000',
            ),
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'dateIso' => '2026-05-31',
            'date' => '31 May 2026',
            'time' => '2:00pm',
            'location' => 'MMH Artist',
            'capacity' => 18,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Character design prompts', 'Texture and material studies', 'Fantasy/nature reference exercises', 'Small-group creative guidance'),
            'goodFor' => array('Illustrators developing character ideas', 'Beginners who prefer imaginative prompts', 'Fantasy and folklore sketchbook practice'),
            'notes' => array('Bring a sketchbook and preferred dry materials.', 'Reference materials and simple prompts are provided.', 'Use the notes field for access needs or anything Miles should know.'),
        ),
        array(
            'id' => 'forest-creature-costume-drawing-2026-06-06',
            'wpEventId' => 'forest-creature-costume-drawing-2026-06-06',
            'title' => 'Forest Creature Costume Drawing Night',
            'eyebrow' => 'Fantasy life drawing',
            'categoryTitle' => 'Worldweaver Workshops',
            'categorySlug' => 'world-weaver-workshops',
            'categoryUrl' => '/events/category/world-weaver-workshops/',
            'description' => 'A night of costumed figure drawing with creaturely silhouettes, natural textures, and story-led poses.',
            'sessionTitle' => 'Draw a figure that feels like it stepped out of a hidden grove.',
            'sessionDescription' => 'This workshop keeps the life drawing structure familiar while changing the mood: longer fantasy poses, layered costume references, and a focus on gesture, silhouette, and atmosphere. Miles guides the room through observation first, then gentle exaggeration and character choices.',
            'teacherTitle' => 'A practical drawing session with a more theatrical subject.',
            'teacherDescription' => 'Miles guides each session with an emphasis on clarity, patience, and creative confidence, helping students build drawings that feel observed rather than copied.',
            'reviewsHeading' => 'From people who have drawn with Miles.',
            'reviewsIntro' => 'Life Drawing with a Magical Twist!',
            'imageUrl' => 'https://picsum.photos/seed/mmh-forest-creature-drawing/1400/1000',
            'images' => array(
                'https://picsum.photos/seed/mmh-forest-creature-drawing/1400/1000',
                'https://picsum.photos/seed/mmh-creature-costume/1400/1000',
                'https://picsum.photos/seed/mmh-gesture-drawing/1400/1000',
            ),
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'dateIso' => '2026-06-06',
            'date' => '6 June 2026',
            'time' => '6:30pm',
            'location' => 'MMH Artist',
            'capacity' => 24,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Costumed model drawing', 'Gesture and silhouette studies', 'Short and medium pose structure', 'Guidance on story-led figure choices'),
            'goodFor' => array('Life drawers wanting a more imaginative session', 'Fantasy artists studying costume and pose', 'Beginners comfortable trying timed drawing'),
            'notes' => array('Bring drawing materials you like using for quick studies.', 'Tea and light refreshments are provided.', 'This is a drawing workshop rather than a finished illustration class.'),
        ),
        array(
            'id' => 'botanical-ink-illustration-2026-06-13',
            'wpEventId' => 'botanical-ink-illustration-2026-06-13',
            'title' => 'Botanical Ink Illustration Morning',
            'eyebrow' => 'Illustration study',
            'categoryTitle' => 'Illustration Studies',
            'categorySlug' => 'illustration-studies',
            'categoryUrl' => '/events/category/illustration-studies/',
            'description' => 'A quieter study session for drawing leaves, branches, seed pods, and natural textures with ink.',
            'sessionTitle' => 'Study natural forms and turn them into confident ink drawings.',
            'sessionDescription' => 'This morning workshop focuses on observation, mark-making, and composition. Students work from botanical references and simple natural objects, building from loose studies into a small finished ink piece.',
            'teacherTitle' => 'A calm introduction to illustrative mark-making.',
            'teacherDescription' => 'Miles often draws inspiration from the natural world. This session turns that interest into practical exercises for line weight, rhythm, texture, and visual restraint.',
            'reviewsHeading' => 'From the broader MMH Artist community.',
            'reviewsIntro' => 'Life Drawing with a Magical Twist!',
            'imageUrl' => 'https://picsum.photos/seed/mmh-botanical-ink/1400/1000',
            'images' => array(
                'https://picsum.photos/seed/mmh-botanical-ink/1400/1000',
                'https://picsum.photos/seed/mmh-ink-textures/1400/1000',
                'https://picsum.photos/seed/mmh-leaf-studies/1400/1000',
            ),
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'dateIso' => '2026-06-13',
            'date' => '13 June 2026',
            'time' => '10:30am',
            'location' => 'MMH Artist',
            'capacity' => 16,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Ink mark-making exercises', 'Botanical observation studies', 'Composition guidance', 'A small finished drawing exercise'),
            'goodFor' => array('Beginners interested in illustration', 'Sketchbook practice', 'Artists wanting a slower study session'),
            'notes' => array('Bring a sketchbook if you have one.', 'Basic ink materials and references are provided.', 'Wear clothes suitable for ink work.'),
        ),
        array(
            'id' => 'mythic-map-sketchbook-2026-06-20',
            'wpEventId' => 'mythic-map-sketchbook-2026-06-20',
            'title' => 'Mythic Map Sketchbook Workshop',
            'eyebrow' => 'Illustration study',
            'categoryTitle' => 'Illustration Studies',
            'categorySlug' => 'illustration-studies',
            'categoryUrl' => '/events/category/illustration-studies/',
            'description' => 'Create a small fantasy map using landmarks, forests, borders, symbols, and hand-drawn texture.',
            'sessionTitle' => 'Build a world on the page through symbols, place, and texture.',
            'sessionDescription' => 'This workshop is less about perfect cartography and more about visual storytelling. Miles leads students through map motifs, terrain marks, borders, labels, and composition so each person leaves with a small illustrated world of their own.',
            'teacherTitle' => 'A story-first drawing workshop for worldbuilding.',
            'teacherDescription' => 'Miles combines traditional drawing foundations with fantasy illustration habits, helping students make images that suggest a larger world without needing to explain everything.',
            'reviewsHeading' => 'From the broader MMH Artist community.',
            'reviewsIntro' => 'Life Drawing with a Magical Twist!',
            'imageUrl' => 'https://picsum.photos/seed/mmh-mythic-map/1400/1000',
            'images' => array(
                'https://picsum.photos/seed/mmh-mythic-map/1400/1000',
                'https://picsum.photos/seed/mmh-map-symbols/1400/1000',
                'https://picsum.photos/seed/mmh-sketchbook-map/1400/1000',
            ),
            'classBentoReviewsUrl' => 'https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1',
            'classBentoProfileUrl' => 'https://classbento.com.au/mmh-artist?wtn=sbshqgz5ztau&only_5_star=1#reviews',
            'dateIso' => '2026-06-20',
            'date' => '20 June 2026',
            'time' => '1:00pm',
            'location' => 'MMH Artist',
            'capacity' => 20,
            'ticketSingle' => 3500,
            'ticketDouble' => 6000,
            'includes' => array('Map symbol exercises', 'Terrain and border drawing', 'Composition planning', 'Guided sketchbook development'),
            'goodFor' => array('Fantasy worldbuilders', 'Dungeons and tabletop fans', 'Illustrators who like narrative drawing prompts'),
            'notes' => array('Bring a pencil, eraser, and pen if you have preferred tools.', 'Reference sheets are provided.', 'No map-making experience required.'),
        ),
    );
}

function mmh_events_checkout_get_meta($post_id, $key, $default = '') {
    $value = get_post_meta($post_id, '_mmh_' . $key, true);
    return $value !== '' ? $value : $default;
}

function mmh_events_checkout_lines_to_array($value) {
    if (is_array($value)) {
        return array_values(array_filter(array_map('trim', $value)));
    }

    return array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', (string) $value))));
}

function mmh_events_checkout_get_event_sync_id($post) {
    $stored_id = mmh_events_checkout_get_meta($post->ID, 'supabase_event_id');

    if ($stored_id !== '') {
        return $stored_id;
    }

    return 'wp-' . $post->ID;
}

function mmh_events_checkout_get_post_summary($post_id) {
    if (has_excerpt($post_id)) {
        return get_the_excerpt($post_id);
    }

    return wp_strip_all_tags(get_post_field('post_content', $post_id));
}

function mmh_events_checkout_get_date_display($post_id, $date_iso) {
    $display_date = mmh_events_checkout_get_meta($post_id, 'date_display');

    if ($display_date !== '') {
        return $display_date;
    }

    if ($date_iso !== '') {
        $timestamp = strtotime($date_iso);
        if ($timestamp) {
            return date_i18n('j F Y', $timestamp);
        }
    }

    return $date_iso;
}

function mmh_events_checkout_get_booking_status_for_post($post) {
    if ($post->post_status === 'publish') {
        return 'active';
    }

    if (in_array($post->post_status, array('trash', 'private'), true)) {
        return 'hidden';
    }

    return 'draft';
}

function mmh_events_checkout_get_supabase_service_role_key() {
    return defined('MMH_SUPABASE_SERVICE_ROLE_KEY') ? MMH_SUPABASE_SERVICE_ROLE_KEY : '';
}

function mmh_events_checkout_get_supabase_url() {
    return defined('MMH_SUPABASE_URL') ? untrailingslashit(MMH_SUPABASE_URL) : '';
}

function mmh_events_checkout_get_supabase_functions_base_url() {
    if (defined('MMH_SUPABASE_FUNCTIONS_BASE_URL')) {
        return untrailingslashit(MMH_SUPABASE_FUNCTIONS_BASE_URL);
    }

    $supabase_url = mmh_events_checkout_get_supabase_url();
    return $supabase_url !== '' ? $supabase_url . '/functions/v1' : '';
}

function mmh_events_checkout_can_sync_to_supabase() {
    return mmh_events_checkout_get_supabase_url() !== '' && mmh_events_checkout_get_supabase_service_role_key() !== '';
}

function mmh_events_checkout_supabase_request($method, $path, $body = null, $query = array()) {
    if (!mmh_events_checkout_can_sync_to_supabase()) {
        return new WP_Error(
            'mmh_supabase_not_configured',
            'Supabase server-side credentials are not configured in WordPress.'
        );
    }

    $supabase_url = mmh_events_checkout_get_supabase_url();
    $service_role_key = mmh_events_checkout_get_supabase_service_role_key();
    $endpoint = $supabase_url . $path;

    if (!empty($query)) {
        $endpoint = add_query_arg($query, $endpoint);
    }

    $args = array(
        'method' => strtoupper($method),
        'headers' => array(
            'apikey' => $service_role_key,
            'Authorization' => 'Bearer ' . $service_role_key,
            'Content-Type' => 'application/json',
        ),
        'timeout' => 15,
    );

    if ($body !== null) {
        $args['body'] = wp_json_encode($body);
    }

    $response = wp_remote_request($endpoint, $args);

    if (is_wp_error($response)) {
        return $response;
    }

    $status_code = wp_remote_retrieve_response_code($response);
    $response_body = wp_remote_retrieve_body($response);
    $decoded_body = $response_body !== '' ? json_decode($response_body, true) : null;

    if ($status_code < 200 || $status_code >= 300) {
        return new WP_Error(
            'mmh_supabase_request_failed',
            is_array($decoded_body) && isset($decoded_body['message']) ? $decoded_body['message'] : ($response_body ? $response_body : 'Supabase request failed.'),
            array('status' => $status_code)
        );
    }

    return $decoded_body;
}

function mmh_events_checkout_supabase_function_request($function_name, $body = null) {
    if (!mmh_events_checkout_can_sync_to_supabase()) {
        return new WP_Error(
            'mmh_supabase_not_configured',
            'Supabase server-side credentials are not configured in WordPress.'
        );
    }

    $functions_base_url = mmh_events_checkout_get_supabase_functions_base_url();
    if ($functions_base_url === '') {
        return new WP_Error(
            'mmh_supabase_functions_not_configured',
            'Supabase functions URL is not configured in WordPress.'
        );
    }

    $service_role_key = mmh_events_checkout_get_supabase_service_role_key();
    $response = wp_remote_post($functions_base_url . '/' . $function_name, array(
        'headers' => array(
            'apikey' => $service_role_key,
            'Authorization' => 'Bearer ' . $service_role_key,
            'Content-Type' => 'application/json',
        ),
        'body' => $body !== null ? wp_json_encode($body) : '{}',
        'timeout' => 20,
    ));

    if (is_wp_error($response)) {
        return $response;
    }

    $status_code = wp_remote_retrieve_response_code($response);
    $response_body = wp_remote_retrieve_body($response);
    $decoded_body = $response_body !== '' ? json_decode($response_body, true) : null;

    if ($status_code < 200 || $status_code >= 300) {
        return new WP_Error(
            'mmh_supabase_function_failed',
            is_array($decoded_body) && isset($decoded_body['error']) ? $decoded_body['error'] : ($response_body ? $response_body : 'Supabase function request failed.'),
            array('status' => $status_code)
        );
    }

    return $decoded_body;
}

function mmh_events_checkout_cents_to_aud($value) {
    if ($value === '') {
        return '';
    }

    return number_format(((int) $value) / 100, 2, '.', '');
}

function mmh_events_checkout_aud_to_cents($value) {
    $normalized = preg_replace('/[^0-9.]/', '', (string) $value);

    if ($normalized === '') {
        return '';
    }

    return (string) round(((float) $normalized) * 100);
}

function mmh_events_checkout_post_to_event($post) {
    $post_id = $post->ID;
    $terms = get_the_terms($post_id, 'mmh_event_category');
    $primary_term = (!is_wp_error($terms) && !empty($terms)) ? array_values($terms)[0] : null;
    $featured_image = get_the_post_thumbnail_url($post_id, 'large');
    $image_url = mmh_events_checkout_get_meta($post_id, 'image_url', $featured_image ? $featured_image : '');
    $gallery_images = mmh_events_checkout_lines_to_array(mmh_events_checkout_get_meta($post_id, 'images', ''));

    if (empty($gallery_images) && $image_url) {
        $gallery_images = array($image_url);
    }

    $date_iso = mmh_events_checkout_get_meta($post_id, 'date_iso');
    $event_sync_id = mmh_events_checkout_get_event_sync_id($post);
    $overview = mmh_events_checkout_get_meta($post_id, 'overview', mmh_events_checkout_get_post_summary($post_id));
    $more_details_title = mmh_events_checkout_get_meta($post_id, 'more_details_title', mmh_events_checkout_get_meta($post_id, 'session_title'));
    $more_details = mmh_events_checkout_get_meta($post_id, 'more_details', mmh_events_checkout_get_meta($post_id, 'session_description', wp_strip_all_tags(get_post_field('post_content', $post_id))));
    $what_you_get = mmh_events_checkout_lines_to_array(mmh_events_checkout_get_meta($post_id, 'what_you_get', mmh_events_checkout_get_meta($post_id, 'includes')));
    $what_to_bring = mmh_events_checkout_lines_to_array(mmh_events_checkout_get_meta($post_id, 'what_to_bring', mmh_events_checkout_get_meta($post_id, 'notes')));

    return array(
        'id' => $event_sync_id,
        'wpEventId' => $event_sync_id,
        'slug' => $post->post_name,
        'title' => get_the_title($post_id),
        'eyebrow' => mmh_events_checkout_get_meta($post_id, 'eyebrow', $primary_term ? $primary_term->name : 'Workshop'),
        'categoryTitle' => $primary_term ? $primary_term->name : '',
        'categorySlug' => $primary_term ? $primary_term->slug : '',
        'categoryUrl' => $primary_term ? get_term_link($primary_term) : '',
        'overview' => $overview,
        'description' => $overview,
        'moreDetailsTitle' => $more_details_title,
        'moreDetails' => $more_details,
        'whatYouGet' => $what_you_get,
        'whatToBring' => $what_to_bring,
        'accessibility' => mmh_events_checkout_get_meta($post_id, 'accessibility'),
        'venueInfo' => mmh_events_checkout_get_meta($post_id, 'venue_info'),
        'cancellationPolicy' => mmh_events_checkout_get_meta($post_id, 'cancellation_policy'),
        'sessionTitle' => $more_details_title,
        'sessionDescription' => $more_details,
        'teacherTitle' => mmh_events_checkout_get_meta($post_id, 'teacher_title'),
        'teacherDescription' => mmh_events_checkout_get_meta($post_id, 'teacher_description'),
        'reviewsHeading' => mmh_events_checkout_get_meta($post_id, 'reviews_heading'),
        'reviewsIntro' => mmh_events_checkout_get_meta($post_id, 'reviews_intro'),
        'imageUrl' => $image_url,
        'images' => $gallery_images,
        'classBentoReviewsUrl' => mmh_events_checkout_get_meta($post_id, 'classbento_reviews_url'),
        'classBentoProfileUrl' => mmh_events_checkout_get_meta($post_id, 'classbento_profile_url'),
        'dateIso' => $date_iso,
        'date' => mmh_events_checkout_get_date_display($post_id, $date_iso),
        'time' => mmh_events_checkout_get_meta($post_id, 'time'),
        'location' => mmh_events_checkout_get_meta($post_id, 'location'),
        'capacity' => (int) mmh_events_checkout_get_meta($post_id, 'capacity', 0),
        'ticketSingle' => (int) mmh_events_checkout_get_meta($post_id, 'ticket_single', 3500),
        'ticketDouble' => (int) mmh_events_checkout_get_meta($post_id, 'ticket_double', 6000),
        'includes' => $what_you_get,
        'goodFor' => mmh_events_checkout_lines_to_array(mmh_events_checkout_get_meta($post_id, 'good_for')),
        'notes' => $what_to_bring,
    );
}

function mmh_events_checkout_get_supabase_event_payload($post) {
    $event = mmh_events_checkout_post_to_event($post);

    return array(
        'wp_event_id' => $event['wpEventId'],
        'wp_post_id' => (int) $post->ID,
        'wp_slug' => $event['slug'],
        'title' => $event['title'],
        'overview' => $event['overview'],
        'event_date_iso' => $event['dateIso'],
        'event_date' => $event['date'],
        'event_time' => $event['time'],
        'event_end_time' => mmh_events_checkout_get_meta($post->ID, 'event_end_time', '20:30'),
        'reminder_send_time' => mmh_events_checkout_get_meta($post->ID, 'reminder_send_time', '10:00'),
        'review_send_time' => mmh_events_checkout_get_meta($post->ID, 'event_end_time', '20:30'),
        'email_timezone' => 'Australia/Sydney',
        'location' => $event['location'],
        'venue_info' => $event['venueInfo'],
        'accessibility' => $event['accessibility'],
        'cancellation_policy' => $event['cancellationPolicy'],
        'wp_event_url' => get_permalink($post),
        'review_url' => $event['classBentoProfileUrl'],
        'capacity' => (int) $event['capacity'],
        'ticket_single' => (int) $event['ticketSingle'],
        'ticket_double' => (int) $event['ticketDouble'],
        'currency' => 'aud',
        'status' => mmh_events_checkout_get_booking_status_for_post($post),
        'synced_at' => gmdate('c'),
        'updated_at' => gmdate('c'),
    );
}

function mmh_events_checkout_sync_event_to_supabase($post_id) {
    if (!mmh_events_checkout_can_sync_to_supabase()) {
        return true;
    }

    $post = get_post($post_id);
    if (!$post || $post->post_type !== 'mmh_event') {
        return true;
    }

    $supabase_url = mmh_events_checkout_get_supabase_url();
    $service_role_key = mmh_events_checkout_get_supabase_service_role_key();
    $endpoint = add_query_arg(
        'on_conflict',
        'wp_event_id',
        $supabase_url . '/rest/v1/events'
    );

    $response = wp_remote_post($endpoint, array(
        'headers' => array(
            'apikey' => $service_role_key,
            'Authorization' => 'Bearer ' . $service_role_key,
            'Content-Type' => 'application/json',
            'Prefer' => 'resolution=merge-duplicates,return=representation',
        ),
        'body' => wp_json_encode(mmh_events_checkout_get_supabase_event_payload($post)),
        'timeout' => 15,
    ));

    if (is_wp_error($response)) {
        update_post_meta($post_id, '_mmh_supabase_sync_error', $response->get_error_message());
        return $response;
    }

    $status_code = wp_remote_retrieve_response_code($response);
    if ($status_code < 200 || $status_code >= 300) {
        $message = wp_remote_retrieve_body($response);
        $error = new WP_Error(
            'mmh_supabase_sync_failed',
            $message ? $message : 'Supabase event sync failed.'
        );

        update_post_meta($post_id, '_mmh_supabase_sync_error', $error->get_error_message());
        return $error;
    }

    update_post_meta($post_id, '_mmh_supabase_synced_at', current_time('mysql'));
    delete_post_meta($post_id, '_mmh_supabase_sync_error');

    return true;
}

function mmh_events_checkout_get_events($category = '') {
    $query_args = array(
        'post_type' => 'mmh_event',
        'post_status' => 'publish',
        'posts_per_page' => -1,
        'meta_key' => '_mmh_date_iso',
        'orderby' => 'meta_value',
        'order' => 'ASC',
    );

    if ($category) {
        $query_args['tax_query'] = array(
            array(
                'taxonomy' => 'mmh_event_category',
                'field' => 'slug',
                'terms' => sanitize_title($category),
            ),
        );
    }

    $query = new WP_Query($query_args);
    $events = array();

    foreach ($query->posts as $post) {
        $events[] = mmh_events_checkout_post_to_event($post);
    }

    wp_reset_postdata();

    if (!empty($events)) {
        return $events;
    }

    if (!mmh_events_checkout_allow_fallback_events()) {
        return array();
    }

    $fallback_events = array_map('mmh_events_checkout_normalize_fallback_event', mmh_events_checkout_fallback_events());

    if (!$category) {
        return $fallback_events;
    }

    return array_values(array_filter($fallback_events, function ($event) use ($category) {
        return isset($event['categorySlug']) && sanitize_title($event['categorySlug']) === sanitize_title($category);
    }));
}

function mmh_events_checkout_normalize_fallback_event($event) {
    $event['slug'] = isset($event['slug']) ? $event['slug'] : sanitize_title($event['title']);
    $event['overview'] = isset($event['overview']) ? $event['overview'] : ($event['description'] ?? '');
    $event['moreDetailsTitle'] = isset($event['moreDetailsTitle']) ? $event['moreDetailsTitle'] : ($event['sessionTitle'] ?? '');
    $event['moreDetails'] = isset($event['moreDetails']) ? $event['moreDetails'] : ($event['sessionDescription'] ?? '');
    $event['whatYouGet'] = isset($event['whatYouGet']) ? $event['whatYouGet'] : ($event['includes'] ?? array());
    $event['whatToBring'] = isset($event['whatToBring']) ? $event['whatToBring'] : ($event['notes'] ?? array());
    $event['description'] = $event['overview'];
    $event['sessionTitle'] = $event['moreDetailsTitle'];
    $event['sessionDescription'] = $event['moreDetails'];
    $event['includes'] = $event['whatYouGet'];
    $event['notes'] = $event['whatToBring'];

    if (!isset($event['venueInfo'])) {
        $event['venueInfo'] = '';
    }

    if (!isset($event['accessibility'])) {
        $event['accessibility'] = '';
    }

    if (!isset($event['cancellationPolicy'])) {
        $event['cancellationPolicy'] = 'You can cancel this class up to 3 days before the date. Cancellations after this are not refundable, but can be used as a credit to put towards your next class.';
    }

    return $event;
}

function mmh_events_checkout_get_event_by_slug($slug) {
    $sanitized_slug = sanitize_title($slug);
    $post = get_page_by_path($sanitized_slug, OBJECT, 'mmh_event');

    if ($post && $post->post_status === 'publish') {
        return mmh_events_checkout_post_to_event($post);
    }

    foreach (mmh_events_checkout_get_events() as $event) {
        $event_slug = isset($event['slug']) ? $event['slug'] : sanitize_title($event['title']);
        if (
            sanitize_title($event_slug) === $sanitized_slug
            || sanitize_title($event['wpEventId']) === $sanitized_slug
            || sanitize_title($event['id']) === $sanitized_slug
        ) {
            return $event;
        }
    }

    return null;
}

function mmh_events_checkout_get_category_summaries($events = null) {
    $events = is_array($events) ? $events : mmh_events_checkout_get_events();
    $categories = array();

    foreach ($events as $event) {
        if (empty($event['categorySlug']) || empty($event['categoryTitle'])) {
            continue;
        }

        $slug = sanitize_title($event['categorySlug']);
        if (!isset($categories[$slug])) {
            $categories[$slug] = array(
                'slug' => $event['categorySlug'],
                'title' => $event['categoryTitle'],
                'count' => 0,
                'url' => $event['categoryUrl'] ?? '',
            );
        }

        $categories[$slug]['count']++;
    }

    uasort($categories, function ($first, $second) {
        return strcmp($first['title'], $second['title']);
    });

    return array_values($categories);
}

function mmh_events_checkout_register_rest_routes() {
    register_rest_route('mmh-events/v1', '/events', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'mmh_events_checkout_rest_get_events',
        'permission_callback' => '__return_true',
        'args' => array(
            'category' => array(
                'description' => 'Optional event category slug.',
                'required' => false,
                'sanitize_callback' => 'sanitize_title',
            ),
        ),
    ));

    register_rest_route('mmh-events/v1', '/events/(?P<slug>[a-zA-Z0-9-_]+)', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'mmh_events_checkout_rest_get_event',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('mmh-events/v1', '/categories', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'mmh_events_checkout_rest_get_categories',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('mmh-events/v1', '/admin/events/(?P<event_id>[a-zA-Z0-9-_]+)/bookings', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'mmh_events_checkout_rest_admin_get_event_bookings',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
    ));

    register_rest_route('mmh-events/v1', '/admin/events/(?P<event_id>[a-zA-Z0-9-_]+)/external-guests', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'mmh_events_checkout_rest_admin_add_external_guest',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
    ));

    register_rest_route('mmh-events/v1', '/admin/bookings/(?P<booking_id>[a-f0-9-]+)/resend-confirmation', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'mmh_events_checkout_rest_admin_resend_confirmation',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
    ));

    register_rest_route('mmh-events/v1', '/admin/coupons', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'mmh_events_checkout_rest_admin_get_coupons',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
        'args' => array(
            'event_id' => array(
                'description' => 'Optional WordPress event sync ID for event-specific coupon context.',
                'required' => false,
                'sanitize_callback' => 'sanitize_text_field',
            ),
        ),
    ));

    register_rest_route('mmh-events/v1', '/admin/coupons', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'mmh_events_checkout_rest_admin_create_coupon',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
    ));

    register_rest_route('mmh-events/v1', '/admin/coupons/(?P<coupon_id>[a-f0-9-]+)', array(
        'methods' => WP_REST_Server::EDITABLE,
        'callback' => 'mmh_events_checkout_rest_admin_update_coupon',
        'permission_callback' => 'mmh_events_checkout_admin_rest_permission',
    ));
}
add_action('rest_api_init', 'mmh_events_checkout_register_rest_routes');

function mmh_events_checkout_rest_get_events($request) {
    $category = sanitize_title((string) $request->get_param('category'));
    $events = mmh_events_checkout_get_events($category);

    return rest_ensure_response(array(
        'events' => $events,
        'categories' => mmh_events_checkout_get_category_summaries(),
    ));
}

function mmh_events_checkout_rest_get_event($request) {
    $event = mmh_events_checkout_get_event_by_slug($request['slug']);

    if (!$event) {
        return new WP_Error(
            'mmh_event_not_found',
            'Event not found.',
            array('status' => 404)
        );
    }

    return rest_ensure_response(array(
        'event' => $event,
    ));
}

function mmh_events_checkout_rest_get_categories() {
    return rest_ensure_response(array(
        'categories' => mmh_events_checkout_get_category_summaries(),
    ));
}

function mmh_events_checkout_admin_rest_permission() {
    return current_user_can('manage_options');
}

function mmh_events_checkout_wp_error_from_supabase($result, $fallback_status = 500) {
    $error_data = is_wp_error($result) ? $result->get_error_data() : array();
    $status = is_array($error_data) && isset($error_data['status']) ? (int) $error_data['status'] : $fallback_status;

    return new WP_Error(
        is_wp_error($result) ? $result->get_error_code() : 'mmh_supabase_error',
        is_wp_error($result) ? $result->get_error_message() : 'Supabase request failed.',
        array('status' => $status)
    );
}

function mmh_events_checkout_map_admin_status($status) {
    return array(
        'eventId' => $status['wp_event_id'] ?? '',
        'eventUuid' => $status['event_id'] ?? '',
        'capacity' => (int) ($status['capacity'] ?? 0),
        'manualBookedCount' => (int) ($status['manual_booked_count'] ?? 0),
        'bookedTicketCount' => (int) ($status['paid_ticket_count'] ?? 0),
        'pendingTicketCount' => (int) ($status['pending_ticket_count'] ?? 0),
        'availableCount' => (int) ($status['available_count'] ?? 0),
        'status' => $status['status'] ?? 'available',
        'label' => $status['label'] ?? '',
    );
}

function mmh_events_checkout_map_admin_booking($booking) {
    return array(
        'id' => $booking['id'] ?? '',
        'status' => $booking['status'] ?? '',
        'source' => $booking['source'] ?? '',
        'name' => $booking['name'] ?? '',
        'email' => $booking['email'] ?? '',
        'phone' => $booking['phone'] ?? '',
        'notes' => $booking['notes'] ?? '',
        'ticketCount' => (int) ($booking['ticket_count'] ?? 0),
        'amount' => (int) ($booking['amount'] ?? 0),
        'originalAmount' => (int) ($booking['original_amount'] ?? 0),
        'discountAmount' => (int) ($booking['discount_amount'] ?? 0),
        'couponCode' => $booking['coupon_code'] ?? '',
        'stripePaymentIntent' => $booking['stripe_payment_intent'] ?? '',
        'createdAt' => $booking['created_at'] ?? '',
        'reservationExpiresAt' => $booking['reservation_expires_at'] ?? '',
        'confirmationEmailSentAt' => $booking['confirmation_email_sent_at'] ?? '',
        'reminderEmailSentAt' => $booking['reminder_email_sent_at'] ?? '',
        'reviewEmailSentAt' => $booking['review_email_sent_at'] ?? '',
    );
}

function mmh_events_checkout_map_admin_coupon($coupon) {
    return array(
        'id' => $coupon['id'] ?? '',
        'code' => $coupon['code'] ?? '',
        'discountType' => $coupon['discount_type'] ?? '',
        'discountValue' => (int) ($coupon['discount_value'] ?? 0),
        'eventUuid' => $coupon['event_id'] ?? '',
        'maxUses' => isset($coupon['max_uses']) ? (int) $coupon['max_uses'] : null,
        'expiresAt' => $coupon['expires_at'] ?? '',
        'active' => (bool) ($coupon['active'] ?? false),
        'createdAt' => $coupon['created_at'] ?? '',
        'updatedAt' => $coupon['updated_at'] ?? '',
    );
}

function mmh_events_checkout_get_admin_event_status($event_id) {
    $status_rows = mmh_events_checkout_supabase_request(
        'POST',
        '/rest/v1/rpc/get_event_status',
        array('target_wp_event_id' => $event_id)
    );

    if (is_wp_error($status_rows)) {
        return $status_rows;
    }

    if (empty($status_rows[0])) {
        return new WP_Error('mmh_event_not_found', 'Event not found in Supabase.', array('status' => 404));
    }

    return mmh_events_checkout_map_admin_status($status_rows[0]);
}

function mmh_events_checkout_get_admin_event_bookings($event_uuid) {
    $bookings = mmh_events_checkout_supabase_request(
        'GET',
        '/rest/v1/bookings',
        null,
        array(
            'event_id' => 'eq.' . $event_uuid,
            'select' => 'id,status,source,name,email,phone,notes,ticket_count,amount,original_amount,discount_amount,coupon_code,stripe_payment_intent,created_at,reservation_expires_at,confirmation_email_sent_at,reminder_email_sent_at,review_email_sent_at',
            'order' => 'created_at.desc',
        )
    );

    if (is_wp_error($bookings)) {
        return $bookings;
    }

    return array_map('mmh_events_checkout_map_admin_booking', is_array($bookings) ? $bookings : array());
}

function mmh_events_checkout_get_admin_coupons($event_id = '') {
    $query = array(
        'select' => 'id,code,discount_type,discount_value,event_id,max_uses,expires_at,active,created_at,updated_at',
        'order' => 'created_at.desc',
    );

    if ($event_id !== '') {
        $status = mmh_events_checkout_get_admin_event_status($event_id);

        if (is_wp_error($status)) {
            return $status;
        }

        $query['or'] = '(event_id.is.null,event_id.eq.' . $status['eventUuid'] . ')';
    }

    $coupons = mmh_events_checkout_supabase_request(
        'GET',
        '/rest/v1/coupons',
        null,
        $query
    );

    if (is_wp_error($coupons)) {
        return $coupons;
    }

    return array_map('mmh_events_checkout_map_admin_coupon', is_array($coupons) ? $coupons : array());
}

function mmh_events_checkout_sanitize_coupon_code($code) {
    return strtoupper(preg_replace('/[^A-Z0-9_-]/', '', strtoupper((string) $code)));
}

function mmh_events_checkout_parse_coupon_discount_value($discount_type, $raw_value) {
    if ($discount_type === 'comp') {
        return 0;
    }

    if ($discount_type === 'percent') {
        return max(0, min(100, absint($raw_value)));
    }

    if ($discount_type === 'fixed') {
        $normalized = preg_replace('/[^0-9.]/', '', (string) $raw_value);
        return $normalized === '' ? 0 : (int) round(((float) $normalized) * 100);
    }

    return 0;
}

function mmh_events_checkout_rest_admin_get_coupons($request) {
    $event_id = sanitize_text_field((string) $request->get_param('event_id'));
    $coupons = mmh_events_checkout_get_admin_coupons($event_id);

    if (is_wp_error($coupons)) {
        return mmh_events_checkout_wp_error_from_supabase($coupons);
    }

    return rest_ensure_response(array(
        'coupons' => $coupons,
    ));
}

function mmh_events_checkout_rest_admin_create_coupon($request) {
    $params = $request->get_json_params();
    $params = is_array($params) ? $params : array();

    $code = mmh_events_checkout_sanitize_coupon_code($params['code'] ?? '');
    $discount_type = sanitize_text_field($params['discountType'] ?? '');
    $event_id = sanitize_text_field($params['eventId'] ?? '');
    $max_uses = isset($params['maxUses']) && $params['maxUses'] !== '' ? absint($params['maxUses']) : null;
    $expires_at = sanitize_text_field($params['expiresAt'] ?? '');
    $discount_value = mmh_events_checkout_parse_coupon_discount_value($discount_type, $params['discountValue'] ?? 0);
    $event_uuid = null;
    $expires_at_timestamp = null;

    if ($code === '') {
        return new WP_Error('mmh_coupon_code_required', 'Coupon code is required.', array('status' => 400));
    }

    if (!in_array($discount_type, array('percent', 'fixed', 'comp'), true)) {
        return new WP_Error('mmh_coupon_discount_invalid', 'Coupon discount type is invalid.', array('status' => 400));
    }

    if ($discount_type !== 'comp' && $discount_value <= 0) {
        return new WP_Error('mmh_coupon_discount_required', 'Coupon discount value must be greater than zero.', array('status' => 400));
    }

    if ($max_uses !== null && $max_uses <= 0) {
        $max_uses = null;
    }

    if ($expires_at !== '') {
        $expires_at_timestamp = strtotime($expires_at);

        if (!$expires_at_timestamp) {
            return new WP_Error('mmh_coupon_expiry_invalid', 'Coupon expiry date is invalid.', array('status' => 400));
        }
    }

    if ($event_id !== '') {
        $status = mmh_events_checkout_get_admin_event_status($event_id);

        if (is_wp_error($status)) {
            return mmh_events_checkout_wp_error_from_supabase($status);
        }

        $event_uuid = $status['eventUuid'];
    }

    $body = array(
        'code' => $code,
        'discount_type' => $discount_type,
        'discount_value' => $discount_value,
        'event_id' => $event_uuid,
        'max_uses' => $max_uses,
        'expires_at' => $expires_at_timestamp ? gmdate('c', $expires_at_timestamp) : null,
        'active' => true,
    );

    $created = mmh_events_checkout_supabase_request(
        'POST',
        '/rest/v1/coupons',
        $body,
        array('select' => 'id,code,discount_type,discount_value,event_id,max_uses,expires_at,active,created_at,updated_at')
    );

    if (is_wp_error($created)) {
        return mmh_events_checkout_wp_error_from_supabase($created, 400);
    }

    $coupons = mmh_events_checkout_get_admin_coupons($event_id);

    if (is_wp_error($coupons)) {
        return mmh_events_checkout_wp_error_from_supabase($coupons);
    }

    return rest_ensure_response(array(
        'coupons' => $coupons,
    ));
}

function mmh_events_checkout_rest_admin_update_coupon($request) {
    $coupon_id = sanitize_text_field($request['coupon_id']);
    $params = $request->get_json_params();
    $params = is_array($params) ? $params : array();
    $event_id = sanitize_text_field($params['eventId'] ?? '');

    if (!isset($params['active'])) {
        return new WP_Error('mmh_coupon_update_empty', 'No coupon update was provided.', array('status' => 400));
    }

    $updated = mmh_events_checkout_supabase_request(
        'PATCH',
        '/rest/v1/coupons',
        array(
            'active' => (bool) $params['active'],
            'updated_at' => gmdate('c'),
        ),
        array(
            'id' => 'eq.' . $coupon_id,
            'select' => 'id,code,discount_type,discount_value,event_id,max_uses,expires_at,active,created_at,updated_at',
        )
    );

    if (is_wp_error($updated)) {
        return mmh_events_checkout_wp_error_from_supabase($updated, 400);
    }

    $coupons = mmh_events_checkout_get_admin_coupons($event_id);

    if (is_wp_error($coupons)) {
        return mmh_events_checkout_wp_error_from_supabase($coupons);
    }

    return rest_ensure_response(array(
        'coupons' => $coupons,
    ));
}

function mmh_events_checkout_rest_admin_get_event_bookings($request) {
    $event_id = sanitize_text_field($request['event_id']);
    $status = mmh_events_checkout_get_admin_event_status($event_id);

    if (is_wp_error($status)) {
        return mmh_events_checkout_wp_error_from_supabase($status);
    }

    $bookings = mmh_events_checkout_get_admin_event_bookings($status['eventUuid']);

    if (is_wp_error($bookings)) {
        return mmh_events_checkout_wp_error_from_supabase($bookings);
    }

    return rest_ensure_response(array(
        'status' => $status,
        'bookings' => $bookings,
    ));
}

function mmh_events_checkout_rest_admin_add_external_guest($request) {
    $event_id = sanitize_text_field($request['event_id']);
    $params = $request->get_json_params();
    $params = is_array($params) ? $params : array();

    $name = sanitize_text_field($params['name'] ?? '');
    $email = sanitize_email($params['email'] ?? '');
    $phone = sanitize_text_field($params['phone'] ?? '');
    $notes = sanitize_textarea_field($params['notes'] ?? '');
    $ticket_count = isset($params['ticketCount']) ? absint($params['ticketCount']) : 1;

    if ($name === '') {
        return new WP_Error('mmh_external_guest_name_required', 'Guest name is required.', array('status' => 400));
    }

    if ($email === '') {
        return new WP_Error('mmh_external_guest_email_required', 'Guest email is required.', array('status' => 400));
    }

    if ($phone === '') {
        return new WP_Error('mmh_external_guest_phone_required', 'Guest phone is required.', array('status' => 400));
    }

    if ($notes === '') {
        return new WP_Error('mmh_external_guest_notes_required', 'Guest notes are required.', array('status' => 400));
    }

    if ($ticket_count < 1 || $ticket_count > 2) {
        return new WP_Error('mmh_external_guest_ticket_count_invalid', 'External guest ticket count must be 1 or 2.', array('status' => 400));
    }

    $result = mmh_events_checkout_supabase_request(
        'POST',
        '/rest/v1/rpc/add_external_booking',
        array(
            'target_wp_event_id' => $event_id,
            'guest_name' => $name,
            'guest_email' => $email,
            'guest_phone' => $phone,
            'guest_notes' => $notes,
            'requested_ticket_count' => $ticket_count,
        )
    );

    if (is_wp_error($result)) {
        return mmh_events_checkout_wp_error_from_supabase($result, 400);
    }

    if ($email !== '' && is_array($result) && !empty($result[0]['booking_id'])) {
        $email_result = mmh_events_checkout_supabase_function_request('resend-confirmation', array(
            'bookingId' => sanitize_text_field($result[0]['booking_id']),
        ));

        if (is_wp_error($email_result)) {
            $response = mmh_events_checkout_rest_admin_get_event_bookings($request);
            $data = $response instanceof WP_REST_Response ? $response->get_data() : array();
            $data['emailWarning'] = 'Guest was added, but the confirmation email failed: ' . $email_result->get_error_message();
            return rest_ensure_response($data);
        }
    }

    return mmh_events_checkout_rest_admin_get_event_bookings($request);
}

function mmh_events_checkout_rest_admin_resend_confirmation($request) {
    $booking_id = sanitize_text_field($request['booking_id']);
    $params = $request->get_json_params();
    $params = is_array($params) ? $params : array();
    $event_id = sanitize_text_field($params['eventId'] ?? '');

    if ($booking_id === '') {
        return new WP_Error('mmh_booking_id_required', 'Booking ID is required.', array('status' => 400));
    }

    $result = mmh_events_checkout_supabase_function_request('resend-confirmation', array(
        'bookingId' => $booking_id,
    ));

    if (is_wp_error($result)) {
        return mmh_events_checkout_wp_error_from_supabase($result, 400);
    }

    if ($event_id !== '') {
        $synthetic_request = new WP_REST_Request('GET', '/mmh-events/v1/admin/events/' . $event_id . '/bookings');
        $synthetic_request->set_param('event_id', $event_id);
        return mmh_events_checkout_rest_admin_get_event_bookings($synthetic_request);
    }

    return rest_ensure_response(array(
        'resend' => $result,
    ));
}

function mmh_events_checkout_meta_fields() {
    return array(
        'event_setup' => array(
            'title' => 'Event setup',
            'description' => 'Core details Miles should edit for each event.',
            'fields' => array(
                'eyebrow' => array('label' => 'Event type label', 'type' => 'text', 'help' => 'Short label shown above titles, e.g. Fantasy life drawing.'),
                'date_iso' => array('label' => 'Event date', 'type' => 'date', 'help' => 'Used for calendar, sorting, reminders, and booking logic.'),
                'date_display' => array('label' => 'Display date override', 'type' => 'text', 'help' => 'Optional. Leave blank to format from the event date.'),
                'time' => array('label' => 'Time', 'type' => 'text'),
                'event_end_time' => array('label' => 'Event end time for review email', 'type' => 'time', 'help' => 'Default is 8:30pm. Used for the same-day review request email.'),
                'reminder_send_time' => array('label' => 'Reminder email send time', 'type' => 'time', 'help' => 'Default is 10:00am the day before.'),
                'location' => array('label' => 'Location', 'type' => 'text'),
                'capacity' => array('label' => 'Capacity', 'type' => 'number', 'help' => 'Total seats available for this event. A two-ticket booking uses two seats.'),
                'ticket_single' => array('label' => 'Single ticket price (AUD)', 'type' => 'money'),
                'ticket_double' => array('label' => 'Two-ticket price (AUD)', 'type' => 'money'),
            ),
        ),
        'public_copy' => array(
            'title' => 'Public event copy',
            'description' => 'Content shown on the event detail page and in confirmation emails.',
            'fields' => array(
                'overview' => array('label' => 'Brief overview', 'type' => 'textarea', 'help' => 'Short summary shown near the top of the event page and on event cards.'),
                'more_details_title' => array('label' => 'More details heading', 'type' => 'text'),
                'more_details' => array('label' => 'More details', 'type' => 'textarea', 'help' => 'Longer event description. Use paragraph breaks for readability.'),
                'what_you_get' => array('label' => 'What you get (one per line)', 'type' => 'textarea'),
                'good_for' => array('label' => 'Good for (one per line)', 'type' => 'textarea'),
                'what_to_bring' => array('label' => 'What to bring / before you arrive (one per line)', 'type' => 'textarea'),
                'accessibility' => array('label' => 'Accessibility information', 'type' => 'textarea'),
                'venue_info' => array('label' => 'Venue/access information for emails', 'type' => 'textarea'),
                'cancellation_policy' => array('label' => 'Cancellation/refund policy', 'type' => 'textarea'),
            ),
        ),
        'media' => array(
            'title' => 'Images',
            'description' => 'For now, use the featured image or paste image URLs. WordPress media gallery picking can be improved later.',
            'fields' => array(
                'image_url' => array('label' => 'Hero image URL override', 'type' => 'url', 'help' => 'Optional if the event has a featured image.'),
                'images' => array('label' => 'Gallery image URLs (one per line)', 'type' => 'textarea'),
            ),
        ),
        'teacher_reviews' => array(
            'title' => 'Teacher and reviews',
            'description' => 'Optional supporting copy and ClassBento review links.',
            'fields' => array(
                'teacher_title' => array('label' => 'Teacher section heading', 'type' => 'text'),
                'teacher_description' => array('label' => 'Teacher section copy', 'type' => 'textarea'),
                'reviews_heading' => array('label' => 'Reviews heading', 'type' => 'text'),
                'reviews_intro' => array('label' => 'Reviews intro', 'type' => 'textarea'),
                'classbento_reviews_url' => array('label' => 'ClassBento reviews widget URL', 'type' => 'url'),
                'classbento_profile_url' => array('label' => 'ClassBento reviews/profile URL', 'type' => 'url'),
            ),
        ),
    );
}

function mmh_events_checkout_flat_meta_fields() {
    $fields = array();

    foreach (mmh_events_checkout_meta_fields() as $section) {
        foreach ($section['fields'] as $key => $field) {
            $fields[$key] = $field;
        }
    }

    return $fields;
}

function mmh_events_checkout_add_meta_box() {
    add_meta_box(
        'mmh-event-details',
        'MMH Event Details',
        'mmh_events_checkout_render_meta_box',
        'mmh_event',
        'normal',
        'high'
    );
}
add_action('add_meta_boxes', 'mmh_events_checkout_add_meta_box');

function mmh_events_checkout_render_meta_box($post) {
    wp_nonce_field('mmh_events_checkout_save_event', 'mmh_events_checkout_nonce');

    foreach (mmh_events_checkout_meta_fields() as $section) {
        echo '<div style="border-top:1px solid #dcdcde;margin-top:18px;padding-top:12px;">';
        echo '<h3 style="margin:0 0 4px;">' . esc_html($section['title']) . '</h3>';
        if (!empty($section['description'])) {
            echo '<p style="margin:0 0 12px;color:#646970;">' . esc_html($section['description']) . '</p>';
        }

        echo '<table class="form-table"><tbody>';
        foreach ($section['fields'] as $key => $field) {
            $value = get_post_meta($post->ID, '_mmh_' . $key, true);
            $input_value = $field['type'] === 'money' ? mmh_events_checkout_cents_to_aud($value) : $value;
            $input_type = $field['type'] === 'money' ? 'number' : $field['type'];
            $step = $field['type'] === 'money' ? ' step="0.01" min="0"' : '';

            echo '<tr><th scope="row"><label for="mmh_' . esc_attr($key) . '">' . esc_html($field['label']) . '</label></th><td>';

            if ($field['type'] === 'textarea') {
                echo '<textarea id="mmh_' . esc_attr($key) . '" name="mmh_' . esc_attr($key) . '" rows="5" style="width:100%;">' . esc_textarea($value) . '</textarea>';
            } else {
                echo '<input id="mmh_' . esc_attr($key) . '" name="mmh_' . esc_attr($key) . '" type="' . esc_attr($input_type) . '" value="' . esc_attr($input_value) . '" style="width:100%;"' . $step . ' />';
            }

            if (!empty($field['help'])) {
                echo '<p class="description">' . esc_html($field['help']) . '</p>';
            }

            echo '</td></tr>';
        }
        echo '</tbody></table>';
        echo '</div>';
    }

    echo '<p class="description" style="margin-top:14px;">Internal booking sync ID is generated automatically from the WordPress event ID. Miles does not need to edit it.</p>';

    $synced_at = get_post_meta($post->ID, '_mmh_supabase_synced_at', true);
    $sync_error = get_post_meta($post->ID, '_mmh_supabase_sync_error', true);

    if ($synced_at) {
        echo '<p class="description">Last synced to Supabase: ' . esc_html($synced_at) . '</p>';
    }

    if ($sync_error) {
        echo '<p class="description" style="color:#b32d2e;">Last Supabase sync error: ' . esc_html($sync_error) . '</p>';
    }
}

function mmh_events_checkout_save_event_meta($post_id) {
    if (!isset($_POST['mmh_events_checkout_nonce']) || !wp_verify_nonce($_POST['mmh_events_checkout_nonce'], 'mmh_events_checkout_save_event')) {
        return;
    }

    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
        return;
    }

    if (!current_user_can('edit_post', $post_id)) {
        return;
    }

    foreach (mmh_events_checkout_flat_meta_fields() as $key => $field) {
        $post_key = 'mmh_' . $key;
        if (!isset($_POST[$post_key])) {
            continue;
        }

        $raw_value = wp_unslash($_POST[$post_key]);
        if ($field['type'] === 'textarea') {
            $value = sanitize_textarea_field($raw_value);
        } elseif ($field['type'] === 'url') {
            $value = esc_url_raw($raw_value);
        } elseif ($field['type'] === 'money') {
            $value = mmh_events_checkout_aud_to_cents($raw_value);
        } elseif ($field['type'] === 'number') {
            $value = (string) absint($raw_value);
        } elseif ($field['type'] === 'time') {
            $value = preg_match('/^\d{2}:\d{2}$/', $raw_value) ? sanitize_text_field($raw_value) : '';
        } else {
            $value = sanitize_text_field($raw_value);
        }

        update_post_meta($post_id, '_mmh_' . $key, $value);
    }
}
add_action('save_post_mmh_event', 'mmh_events_checkout_save_event_meta');

function mmh_events_checkout_sync_event_to_supabase_on_save($post_id, $post, $update) {
    if (wp_is_post_autosave($post_id) || wp_is_post_revision($post_id)) {
        return;
    }

    if (!current_user_can('edit_post', $post_id)) {
        return;
    }

    $result = mmh_events_checkout_sync_event_to_supabase($post_id);

    if (is_wp_error($result)) {
        set_transient(
            'mmh_events_checkout_sync_error_' . get_current_user_id(),
            'MMH event saved in WordPress, but Supabase sync failed: ' . $result->get_error_message(),
            60
        );
    }
}
add_action('save_post_mmh_event', 'mmh_events_checkout_sync_event_to_supabase_on_save', 20, 3);

function mmh_events_checkout_admin_notices() {
    if (current_user_can('manage_options')) {
        $runtime_warnings = mmh_events_checkout_get_runtime_config_warnings();

        if (!empty($runtime_warnings)) {
            echo '<div class="notice notice-warning"><p><strong>MMH Events Checkout configuration:</strong> ' . esc_html(implode(' ', $runtime_warnings)) . '</p></div>';
        }
    }

    $notice_key = 'mmh_events_checkout_sync_error_' . get_current_user_id();
    $message = get_transient($notice_key);

    if (!$message) {
        return;
    }

    delete_transient($notice_key);

    echo '<div class="notice notice-error is-dismissible"><p>' . esc_html($message) . '</p></div>';
}
add_action('admin_notices', 'mmh_events_checkout_admin_notices');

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

function mmh_events_listing_shortcode($atts) {
    $atts = shortcode_atts(
        array(
            'category' => '',
        ),
        $atts,
        'events_listing'
    );

    $events = mmh_events_checkout_get_events($atts['category']);

    if (empty($events)) {
        return '<p>No events found for this category.</p>';
    }

    mmh_events_checkout_enqueue_app($events);

    return '<div id="events-root"></div>';
}
add_shortcode('events_listing', 'mmh_events_listing_shortcode');

function mmh_events_checkout_enqueue_app($events) {
    wp_enqueue_style('mmh-events-checkout-fonts');
    wp_enqueue_style('mmh-events-checkout');
    wp_enqueue_script('mmh-events-checkout');

    wp_localize_script(
        'mmh-events-checkout',
        'EventsCheckoutConfig',
        array(
            'supabaseUrl' => mmh_events_checkout_get_supabase_url(),
            'supabaseAnonKey' => mmh_events_checkout_get_supabase_anon_key(),
            'stripePublishableKey' => mmh_events_checkout_get_stripe_publishable_key(),
            'functionsBaseUrl' => mmh_events_checkout_get_supabase_functions_base_url(),
            'restBaseUrl' => defined('MMH_EVENTS_REST_BASE_URL') ? MMH_EVENTS_REST_BASE_URL : esc_url_raw(rest_url('mmh-events/v1')),
            'adminRestBaseUrl' => current_user_can('manage_options') ? esc_url_raw(rest_url('mmh-events/v1/admin')) : '',
            'wpRestNonce' => current_user_can('manage_options') ? wp_create_nonce('wp_rest') : '',
            'currency' => 'aud',
            'configWarnings' => current_user_can('manage_options') ? mmh_events_checkout_get_runtime_config_warnings() : array(),
            'events' => $events,
        )
    );
}

function mmh_events_checkout_is_react_frontend_route() {
    return is_post_type_archive('mmh_event') || is_singular('mmh_event') || is_tax('mmh_event_category');
}

function mmh_events_checkout_get_frontend_route_events() {
    if (is_tax('mmh_event_category')) {
        $term = get_queried_object();
        if ($term && !is_wp_error($term) && !empty($term->slug)) {
            return mmh_events_checkout_get_events($term->slug);
        }
    }

    return mmh_events_checkout_get_events();
}

function mmh_events_checkout_render_frontend_route() {
    if (!mmh_events_checkout_is_react_frontend_route()) {
        return;
    }

    status_header(200);
    nocache_headers();
    mmh_events_checkout_enqueue_app(mmh_events_checkout_get_frontend_route_events());

    get_header();
    echo '<main id="primary" class="site-main mmh-events-app-shell">';
    echo '<div id="events-root"></div>';
    echo '</main>';
    get_footer();
    exit;
}
add_action('template_redirect', 'mmh_events_checkout_render_frontend_route');

function mmh_events_checkout_document_title($title) {
    if (!mmh_events_checkout_is_react_frontend_route()) {
        return $title;
    }

    if (is_singular('mmh_event')) {
        return get_the_title() . ' | MMH Artist';
    }

    if (is_tax('mmh_event_category')) {
        $term = get_queried_object();
        if ($term && !is_wp_error($term)) {
            return $term->name . ' | MMH Artist Workshops';
        }
    }

    return 'Events | MMH Artist';
}
add_filter('pre_get_document_title', 'mmh_events_checkout_document_title');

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
