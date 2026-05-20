<?php

declare(strict_types=1);

define('ABSPATH', __DIR__ . '/../');
define('OBJECT', 'OBJECT');

$GLOBALS['mmh_registered_actions'] = array();
$GLOBALS['mmh_registered_filters'] = array();
$GLOBALS['mmh_registered_shortcodes'] = array();
$GLOBALS['mmh_registered_rest_routes'] = array();
$GLOBALS['mmh_enqueued_styles'] = array();
$GLOBALS['mmh_enqueued_scripts'] = array();
$GLOBALS['mmh_localized_scripts'] = array();
$GLOBALS['mmh_mock_posts'] = array();
$GLOBALS['mmh_mock_meta'] = array();
$GLOBALS['mmh_mock_terms'] = array();
$GLOBALS['mmh_mock_remote_requests'] = array();
$GLOBALS['mmh_mock_remote_response'] = array('response' => array('code' => 200), 'body' => '{"ok":true}');

class WP_Error {
    private string $code;
    private string $message;
    private mixed $data;

    public function __construct(string $code = '', string $message = '', mixed $data = null) {
        $this->code = $code;
        $this->message = $message;
        $this->data = $data;
    }

    public function get_error_code(): string {
        return $this->code;
    }

    public function get_error_message(): string {
        return $this->message;
    }

    public function get_error_data(): mixed {
        return $this->data;
    }
}

class WP_REST_Response {
    public function __construct(private mixed $data) {}

    public function get_data(): mixed {
        return $this->data;
    }
}

class WP_REST_Server {
    public const READABLE = 'GET';
    public const CREATABLE = 'POST';
    public const EDITABLE = 'PATCH';
}

class WP_REST_Request implements ArrayAccess {
    private array $params = array();
    private array $json = array();

    public function __construct(private string $method = 'GET', private string $route = '') {}

    public function set_param(string $key, mixed $value): void {
        $this->params[$key] = $value;
    }

    public function get_param(string $key): mixed {
        return $this->params[$key] ?? null;
    }

    public function set_json_params(array $params): void {
        $this->json = $params;
    }

    public function get_json_params(): array {
        return $this->json;
    }

    public function offsetExists(mixed $offset): bool {
        return array_key_exists($offset, $this->params);
    }

    public function offsetGet(mixed $offset): mixed {
        return $this->params[$offset] ?? null;
    }

    public function offsetSet(mixed $offset, mixed $value): void {
        $this->params[$offset] = $value;
    }

    public function offsetUnset(mixed $offset): void {
        unset($this->params[$offset]);
    }
}

class WP_Query {
    public array $posts = array();

    public function __construct(array $args = array()) {
        $posts = array_values($GLOBALS['mmh_mock_posts']);

        if (($args['post_type'] ?? '') !== '') {
            $posts = array_values(array_filter($posts, fn($post) => $post->post_type === $args['post_type']));
        }

        if (($args['post_status'] ?? '') !== '') {
            $posts = array_values(array_filter($posts, fn($post) => $post->post_status === $args['post_status']));
        }

        if (!empty($args['tax_query'][0]['terms'])) {
            $term_slug = $args['tax_query'][0]['terms'];
            $posts = array_values(array_filter($posts, function ($post) use ($term_slug) {
                $terms = $GLOBALS['mmh_mock_terms'][$post->ID] ?? array();
                foreach ($terms as $term) {
                    if ($term->slug === $term_slug) {
                        return true;
                    }
                }
                return false;
            }));
        }

        usort($posts, function ($first, $second) {
            $first_date = $GLOBALS['mmh_mock_meta'][$first->ID]['_mmh_date_iso'] ?? '';
            $second_date = $GLOBALS['mmh_mock_meta'][$second->ID]['_mmh_date_iso'] ?? '';
            return strcmp($first_date, $second_date);
        });

        $this->posts = $posts;
    }
}

function add_action(...$args): void { $GLOBALS['mmh_registered_actions'][] = $args; }
function add_filter(...$args): void { $GLOBALS['mmh_registered_filters'][] = $args; }
function add_shortcode(string $tag, callable|string $callback): void { $GLOBALS['mmh_registered_shortcodes'][$tag] = $callback; }
function register_activation_hook(...$args): void {}
function register_deactivation_hook(...$args): void {}
function register_post_type(...$args): void {}
function register_taxonomy(...$args): void {}
function add_rewrite_rule(...$args): void {}
function flush_rewrite_rules(): void {}
function register_rest_route(string $namespace, string $route, array $args): void { $GLOBALS['mmh_registered_rest_routes'][] = compact('namespace', 'route', 'args'); }
function add_meta_box(...$args): void {}
function add_menu_page(...$args): void {}
function wp_nonce_field(...$args): void {}
function wp_verify_nonce(...$args): bool { return true; }
function wp_is_post_autosave(...$args): bool { return false; }
function wp_is_post_revision(...$args): bool { return false; }
function set_transient(...$args): void {}
function get_transient(...$args): mixed { return false; }
function delete_transient(...$args): void {}
function get_current_user_id(): int { return 1; }
function current_user_can(string $capability, mixed ...$args): bool { return in_array($capability, array('manage_options', 'edit_post'), true); }
function plugin_dir_path(string $file): string { return dirname($file) . '/'; }
function plugin_dir_url(string $file): string { return 'https://example.test/wp-content/plugins/' . basename(dirname($file)) . '/'; }
function wp_register_style(...$args): void {}
function wp_register_script(...$args): void {}
function wp_enqueue_style(string $handle): void { $GLOBALS['mmh_enqueued_styles'][] = $handle; }
function wp_enqueue_script(string $handle): void { $GLOBALS['mmh_enqueued_scripts'][] = $handle; }
function wp_localize_script(string $handle, string $name, array $data): void { $GLOBALS['mmh_localized_scripts'][$name] = compact('handle', 'data'); }
function rest_url(string $path = ''): string { return 'https://example.test/wp-json/' . ltrim($path, '/'); }
function wp_create_nonce(string $action): string { return 'nonce-' . $action; }
function shortcode_atts(array $pairs, array $atts, string $shortcode = ''): array { return array_merge($pairs, $atts); }
function rest_ensure_response(mixed $data): WP_REST_Response { return $data instanceof WP_REST_Response ? $data : new WP_REST_Response($data); }
function is_wp_error(mixed $value): bool { return $value instanceof WP_Error; }
function sanitize_title(mixed $value): string { return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower((string) $value)), '-'); }
function sanitize_text_field(mixed $value): string { return trim(strip_tags((string) $value)); }
function sanitize_textarea_field(mixed $value): string { return trim(strip_tags((string) $value)); }
function sanitize_email(mixed $value): string { return filter_var((string) $value, FILTER_VALIDATE_EMAIL) ? (string) $value : ''; }
function esc_url_raw(mixed $value): string { return filter_var((string) $value, FILTER_SANITIZE_URL); }
function esc_html(mixed $value): string { return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8'); }
function esc_attr(mixed $value): string { return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8'); }
function esc_textarea(mixed $value): string { return htmlspecialchars((string) $value, ENT_NOQUOTES, 'UTF-8'); }
function absint(mixed $value): int { return abs((int) $value); }
function wp_json_encode(mixed $value): string { return json_encode($value, JSON_UNESCAPED_SLASHES); }
function wp_unslash(mixed $value): mixed { return $value; }
function untrailingslashit(string $value): string { return rtrim($value, '/'); }
function add_query_arg(array|string $key, mixed $value = null, string $url = ''): string {
    $query = is_array($key) ? $key : array($key => $value);
    $target = is_array($key) ? (string) $value : $url;
    return $target . (str_contains($target, '?') ? '&' : '?') . http_build_query($query);
}
function wp_remote_request(string $endpoint, array $args): array|WP_Error {
    $GLOBALS['mmh_mock_remote_requests'][] = compact('endpoint', 'args');
    return $GLOBALS['mmh_mock_remote_response'];
}
function wp_remote_post(string $endpoint, array $args): array|WP_Error { return wp_remote_request($endpoint, array_merge($args, array('method' => $args['method'] ?? 'POST'))); }
function wp_remote_retrieve_response_code(array $response): int { return (int) ($response['response']['code'] ?? 0); }
function wp_remote_retrieve_body(array $response): string { return (string) ($response['body'] ?? ''); }
function get_post_meta(int $post_id, string $key, bool $single = false): mixed { return $GLOBALS['mmh_mock_meta'][$post_id][$key] ?? ''; }
function update_post_meta(int $post_id, string $key, mixed $value): void { $GLOBALS['mmh_mock_meta'][$post_id][$key] = $value; }
function delete_post_meta(int $post_id, string $key): void { unset($GLOBALS['mmh_mock_meta'][$post_id][$key]); }
function get_post(int $post_id): mixed { return $GLOBALS['mmh_mock_posts'][$post_id] ?? null; }
function get_page_by_path(string $path, string $output, string $post_type): mixed {
    foreach ($GLOBALS['mmh_mock_posts'] as $post) {
        if ($post->post_name === $path && $post->post_type === $post_type) {
            return $post;
        }
    }
    return null;
}
function get_the_terms(int $post_id, string $taxonomy): array|WP_Error|false { return $GLOBALS['mmh_mock_terms'][$post_id] ?? array(); }
function get_the_post_thumbnail_url(int $post_id, string $size): string|false { return $GLOBALS['mmh_mock_meta'][$post_id]['thumbnail_url'] ?? false; }
function has_excerpt(int $post_id): bool { return ($GLOBALS['mmh_mock_posts'][$post_id]->post_excerpt ?? '') !== ''; }
function get_the_excerpt(int $post_id): string { return $GLOBALS['mmh_mock_posts'][$post_id]->post_excerpt ?? ''; }
function get_post_field(string $field, int $post_id): string { return $GLOBALS['mmh_mock_posts'][$post_id]->$field ?? ''; }
function wp_strip_all_tags(string $value): string { return strip_tags($value); }
function date_i18n(string $format, int $timestamp): string { return date($format, $timestamp); }
function get_the_title(int|null $post_id = null): string { return $post_id ? ($GLOBALS['mmh_mock_posts'][$post_id]->post_title ?? '') : 'Current Event'; }
function get_term_link(object $term): string { return '/events/category/' . $term->slug . '/'; }
function get_permalink(object|int $post): string { $post = is_int($post) ? get_post($post) : $post; return '/events/' . $post->post_name . '/'; }
function wp_reset_postdata(): void {}
function current_time(string $type): string { return '2026-05-17 19:45:00'; }
function is_post_type_archive(string $type): bool { return false; }
function is_singular(string $type): bool { return false; }
function is_tax(string $taxonomy): bool { return false; }
function get_queried_object(): mixed { return null; }
function status_header(int $status): void {}
function nocache_headers(): void {}
function get_header(): void {}
function get_footer(): void {}

$plugin_file = getenv('MMH_PLUGIN_FILE') ?: __DIR__ . '/../plugin/events-checkout.php';
require $plugin_file;

$passes = 0;

function assert_same(mixed $expected, mixed $actual, string $label): void {
    global $passes;
    if ($expected !== $actual) {
        fwrite(STDERR, "FAIL: {$label}\nExpected: " . var_export($expected, true) . "\nActual: " . var_export($actual, true) . "\n");
        exit(1);
    }

    $passes++;
    echo "PASS: {$label}\n";
}

function assert_true(bool $condition, string $label): void {
    assert_same(true, $condition, $label);
}

echo "Testing plugin file: {$plugin_file}\n";

assert_same('35.00', mmh_events_checkout_cents_to_aud(3500), 'cents convert to AUD string');
assert_same('6099', mmh_events_checkout_aud_to_cents('$60.99'), 'AUD string converts to cents');
assert_same(array('one', 'two'), mmh_events_checkout_lines_to_array(" one\n\n two "), 'multiline meta becomes trimmed array');
assert_same('MODELCOMP2026', mmh_events_checkout_sanitize_coupon_code(' model comp! 2026 '), 'coupon code sanitizes to uppercase safe format');
assert_same(100, mmh_events_checkout_parse_coupon_discount_value('percent', 125), 'percent coupon clamps to 100');
assert_same(1295, mmh_events_checkout_parse_coupon_discount_value('fixed', '$12.95'), 'fixed coupon parses to cents');
assert_same(0, mmh_events_checkout_parse_coupon_discount_value('comp', 999), 'comp coupon has zero discount value');

$warnings = mmh_events_checkout_get_runtime_config_warnings();
assert_true(in_array('MMH_SUPABASE_URL is missing.', $warnings, true), 'runtime warnings include missing Supabase URL');
assert_true(in_array('MMH_STRIPE_PUBLISHABLE_KEY is missing.', $warnings, true), 'runtime warnings include missing Stripe publishable key');

$fallback_events = mmh_events_checkout_get_events();
assert_same(5, count($fallback_events), 'fallback demo events load in non-production mode');
assert_same(3, count(mmh_events_checkout_get_events('world-weaver-workshops')), 'fallback category filter returns Worldweaver events only');
assert_same('Costumed Fantasy Life Drawing Workshop', mmh_events_checkout_get_event_by_slug('fantasy-life-drawing-2026-05-26')['title'], 'fallback event can be found by sync id slug');

$categories = mmh_events_checkout_get_category_summaries($fallback_events);
assert_same(2, count($categories), 'category summaries collapse fallback events into two categories');
assert_same('Illustration Studies', $categories[0]['title'], 'category summaries sort alphabetically');

$GLOBALS['mmh_mock_posts'][101] = (object) array(
    'ID' => 101,
    'post_type' => 'mmh_event',
    'post_status' => 'publish',
    'post_name' => 'test-workshop',
    'post_title' => 'Test Workshop',
    'post_excerpt' => 'Short overview',
    'post_content' => '<p>Long copy</p>',
);
$GLOBALS['mmh_mock_terms'][101] = array((object) array('name' => 'Worldweaver Workshops', 'slug' => 'world-weaver-workshops'));
$GLOBALS['mmh_mock_meta'][101] = array(
    '_mmh_date_iso' => '2026-07-01',
    '_mmh_time' => '6:30pm',
    '_mmh_location' => 'Studio',
    '_mmh_capacity' => '12',
    '_mmh_ticket_single' => '3500',
    '_mmh_ticket_double' => '6000',
    '_mmh_images' => "https://example.test/a.jpg\nhttps://example.test/b.jpg",
    '_mmh_what_you_get' => "Guidance\nTea",
    '_mmh_what_to_bring' => "Sketchbook\nPencil",
    '_mmh_cancellation_policy' => 'Cancel up to 3 days before.',
    'thumbnail_url' => 'https://example.test/hero.jpg',
);

$mapped_event = mmh_events_checkout_post_to_event($GLOBALS['mmh_mock_posts'][101]);
assert_same('wp-101', $mapped_event['wpEventId'], 'event sync id falls back to wp-post id');
assert_same('Worldweaver Workshops', $mapped_event['categoryTitle'], 'event mapping includes primary category title');
assert_same(12, $mapped_event['capacity'], 'event mapping casts capacity to integer');
assert_same(array('https://example.test/a.jpg', 'https://example.test/b.jpg'), $mapped_event['images'], 'event mapping reads gallery image URLs');
assert_same(array('Guidance', 'Tea'), $mapped_event['whatYouGet'], 'event mapping reads included details');

$payload = mmh_events_checkout_get_supabase_event_payload($GLOBALS['mmh_mock_posts'][101]);
assert_same('active', $payload['status'], 'published event sync payload is active');
assert_same('20:30', $payload['event_end_time'], 'event sync payload applies default end time');
assert_same('10:00', $payload['reminder_send_time'], 'event sync payload applies default reminder time');

define('MMH_SUPABASE_URL', 'https://example.supabase.co/');
define('MMH_SUPABASE_SERVICE_ROLE_KEY', 'service-role-key');

$GLOBALS['mmh_mock_remote_response'] = array('response' => array('code' => 200), 'body' => '[{"id":"row-1"}]');
$request_result = mmh_events_checkout_supabase_request('GET', '/rest/v1/bookings', null, array('event_id' => 'eq.event-uuid'));
$last_request = end($GLOBALS['mmh_mock_remote_requests']);
assert_same(array(array('id' => 'row-1')), $request_result, 'Supabase REST helper decodes successful JSON response');
assert_same('https://example.supabase.co/rest/v1/bookings?event_id=eq.event-uuid', $last_request['endpoint'], 'Supabase REST helper builds query URL');
assert_same('Bearer service-role-key', $last_request['args']['headers']['Authorization'], 'Supabase REST helper sends service role bearer header');

$GLOBALS['mmh_mock_remote_response'] = array('response' => array('code' => 409), 'body' => '{"message":"capacity reached"}');
$failed_request = mmh_events_checkout_supabase_request('POST', '/rest/v1/rpc/add_external_booking', array('x' => 'y'));
assert_true(is_wp_error($failed_request), 'Supabase REST helper returns WP_Error for non-2xx response');
assert_same('capacity reached', $failed_request->get_error_message(), 'Supabase REST helper uses Supabase error message');

$external_request = new WP_REST_Request('POST', '/mmh-events/v1/admin/events/wp-101/external-guests');
$external_request->set_param('event_id', 'wp-101');
$external_request->set_json_params(array(
    'name' => 'Guest',
    'email' => 'guest@example.test',
    'phone' => '0400000000',
    'ticketCount' => 3,
    'notes' => 'Friend of model',
));
$external_error = mmh_events_checkout_rest_admin_add_external_guest($external_request);
assert_true(is_wp_error($external_error), 'external guest route rejects invalid ticket count before network call');
assert_same('mmh_external_guest_ticket_count_invalid', $external_error->get_error_code(), 'external guest invalid ticket count error code is stable');

$coupon_request = new WP_REST_Request('POST', '/mmh-events/v1/admin/coupons');
$coupon_request->set_json_params(array('code' => 'bad', 'discountType' => 'fixed', 'discountValue' => '0'));
$coupon_error = mmh_events_checkout_rest_admin_create_coupon($coupon_request);
assert_true(is_wp_error($coupon_error), 'coupon route rejects zero fixed discount before network call');
assert_same('mmh_coupon_discount_required', $coupon_error->get_error_code(), 'coupon fixed discount validation error code is stable');

$GLOBALS['mmh_mock_posts'] = array();
define('MMH_EVENTS_PRODUCTION_MODE', true);
assert_same(array(), mmh_events_checkout_get_events(), 'production mode disables fallback events when WordPress has none');

echo "PHP plugin smoke tests complete: {$passes} assertions passed.\n";
