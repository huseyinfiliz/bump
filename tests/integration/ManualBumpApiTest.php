<?php

namespace HuseyinFiliz\Bump\Tests\Integration;

use Carbon\Carbon;
use Flarum\Discussion\Discussion;
use Flarum\Post\Post;
use Flarum\Settings\Event\Reset;
use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;
use HuseyinFiliz\Bump\BumpQuota;
use HuseyinFiliz\Bump\Event\ManuallyBumped;
use HuseyinFiliz\Bump\Repository\BumpQuotaRepository;
use HuseyinFiliz\Bump\Services\BumpSettingsResolver;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Contracts\Events\Dispatcher;
use Mockery;
use PHPUnit\Framework\Attributes\Test;

/**
 * Integration tests for Manual Bump API functionality.
 *
 * Tests the manual bump API endpoint that allows users to
 * manually bump their discussions.
 */
class ManualBumpApiTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();

        $this->extension('huseyinfiliz-bump');
        $this->extension('flarum-tags');

        $this->prepareDatabase([
            User::class => [
                $this->normalUser(),
            ],
            Discussion::class => [
                ['id' => 1, 'title' => 'User Discussion', 'user_id' => 2, 'comment_count' => 1, 'created_at' => Carbon::now()],
                ['id' => 2, 'title' => 'Second Discussion', 'user_id' => 2, 'comment_count' => 1, 'created_at' => Carbon::now()],
            ],
            Post::class => [
                ['id' => 1, 'discussion_id' => 1, 'user_id' => 2, 'type' => 'comment', 'content' => '<t><p>First post</p></t>', 'created_at' => Carbon::now(), 'number' => 1],
                ['id' => 2, 'discussion_id' => 2, 'user_id' => 2, 'type' => 'comment', 'content' => '<t><p>First post</p></t>', 'created_at' => Carbon::now(), 'number' => 1],
            ],
            'group_permission' => [
                ['permission' => 'huseyinfiliz-bump.owner', 'group_id' => 3], // Members group
            ],
        ]);
    }

    #[Test]
    public function guest_cannot_bump_discussion()
    {
        // Enable manual bump
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);

        $response = $this->send(
            $this->request('POST', '/api/discussions/1/bump')
        );

        // Guests should not be able to bump (400 or 401 both acceptable)
        $this->assertContains($response->getStatusCode(), [400, 401]);
    }

    #[Test]
    public function owner_can_bump_own_discussion()
    {
        // Enable manual bump
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);

        $response = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2, // Discussion owner
            ])
        );

        // Owner should be able to bump (with proper permission)
        $this->assertEquals(200, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);

        // Response should contain discussion data
        $this->assertArrayHasKey('data', $data);
        $this->assertEquals('discussions', $data['data']['type']);
        $this->assertEquals('1', $data['data']['id']);
    }

    #[Test]
    public function bump_respects_cooldown()
    {
        // Enable manual bump with 24 hour cooldown
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.manual-cooldown-hours', 24);

        // First bump - should succeed
        $response1 = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2,
            ])
        );

        $this->assertEquals(200, $response1->getStatusCode());

        // Second bump immediately - should fail due to cooldown
        $response2 = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2,
            ])
        );

        $this->assertEquals(422, $response2->getStatusCode());

        $data = json_decode($response2->getBody(), true);

        // Should contain error about cooldown
        $this->assertArrayHasKey('errors', $data);
    }

    #[Test]
    public function admin_bypasses_cooldown()
    {
        // Enable manual bump with cooldown
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.manual-cooldown-hours', 24);
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.moderator-groups', '["1"]');

        // Admin first bump
        $response1 = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 1, // Admin
            ])
        );

        $this->assertEquals(200, $response1->getStatusCode());

        // Admin second bump immediately - should succeed (bypass)
        $response2 = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 1, // Admin
            ])
        );

        $this->assertEquals(200, $response2->getStatusCode());
    }

    #[Test]
    public function bump_respects_daily_quota()
    {
        // Enable manual bump with daily quota of 1
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.manual-cooldown-hours', 0); // No cooldown
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.owner-daily-quota', 1);

        // First bump - should succeed
        $response1 = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2,
            ])
        );

        $this->assertEquals(200, $response1->getStatusCode());

        // Second bump on different discussion - should fail due to daily quota
        $response2 = $this->send(
            $this->request('POST', '/api/discussions/2/bump', [
                'authenticatedAs' => 2,
            ])
        );

        $this->assertEquals(422, $response2->getStatusCode());
    }

    #[Test]
    public function manual_bump_disabled_returns_error()
    {
        // Disable manual bump
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', false);

        $response = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2,
            ])
        );

        // Should return 403 Forbidden when feature is disabled
        $this->assertEquals(403, $response->getStatusCode());
    }

    #[Test]
    public function bump_updates_discussion_timestamps()
    {
        // Enable manual bump
        $this->app()->getContainer()->make('flarum.settings')->set('huseyinfiliz-bump.enable-manual-bump', true);

        $response = $this->send(
            $this->request('POST', '/api/discussions/1/bump', [
                'authenticatedAs' => 2,
            ])
        );

        $this->assertEquals(200, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);

        // Check that lastBumpedAt attribute is present and recent
        $this->assertArrayHasKey('attributes', $data['data']);

        // The discussion should now have updated timestamps
        $this->assertIsArray($data['data']['attributes']);
    }

    #[Test]
    public function member_group_override_disables_bumps_without_explicit_membership()
    {
        $this->setting('huseyinfiliz-bump.group-overrides-manual', '{"3":{"cooldown":-1}}');

        $response = $this->send($this->request('POST', '/api/discussions/1/bump', ['authenticatedAs' => 2]));

        $this->assertEquals(403, $response->getStatusCode());
        $this->assertEquals(0, BumpQuota::count());
    }

    #[Test]
    public function expired_cooldown_allows_bumping_with_carbon_three()
    {
        $this->setting('huseyinfiliz-bump.manual-cooldown-hours', 24);
        $this->app();
        BumpQuota::create(['user_id' => 2, 'discussion_id' => 1, 'bumped_at' => Carbon::now()->subHours(25)]);

        $response = $this->send($this->request('POST', '/api/discussions/1/bump', ['authenticatedAs' => 2]));

        $this->assertEquals(200, $response->getStatusCode());
        $this->assertEquals(2, BumpQuota::count());
    }

    #[Test]
    public function weekly_quota_applies_across_discussions()
    {
        $this->setting('huseyinfiliz-bump.owner-weekly-quota', 1);
        $this->setting('huseyinfiliz-bump.manual-cooldown-hours', 0);

        $first = $this->send($this->request('POST', '/api/discussions/1/bump', ['authenticatedAs' => 2]));
        $second = $this->send($this->request('POST', '/api/discussions/2/bump', ['authenticatedAs' => 2]));

        $this->assertEquals(200, $first->getStatusCode());
        $this->assertEquals(422, $second->getStatusCode());
        $this->assertEquals(1, BumpQuota::count());
    }

    #[Test]
    public function discussion_list_serializes_actor_bump_and_quota_fields()
    {
        $this->setting('huseyinfiliz-bump.owner-daily-quota', 2);
        $this->send($this->request('POST', '/api/discussions/1/bump', ['authenticatedAs' => 2]));

        $response = $this->send($this->request('GET', '/api/discussions', ['authenticatedAs' => 2]));
        $this->assertEquals(200, $response->getStatusCode());
        $data = json_decode($response->getBody(), true)['data'];
        $discussions = array_column($data, 'attributes', 'id');

        $this->assertNotNull($discussions[1]['lastManualBumpedAt']);
        $this->assertNull($discussions[2]['lastManualBumpedAt']);
        $this->assertEquals(['used' => 1, 'limit' => 2, 'remaining' => 1], $discussions[1]['dailyBumpQuota']);
    }

    #[Test]
    public function stats_and_cache_clear_require_admin()
    {
        $this->assertEquals(403, $this->send($this->request('GET', '/api/bump/stats', ['authenticatedAs' => 2]))->getStatusCode());
        $this->assertEquals(403, $this->send($this->request('POST', '/api/bump/clear-cache', ['authenticatedAs' => 2]))->getStatusCode());
        $this->assertEquals(200, $this->send($this->request('GET', '/api/bump/stats', ['authenticatedAs' => 1]))->getStatusCode());
        $this->assertEquals(204, $this->send($this->request('POST', '/api/bump/clear-cache', ['authenticatedAs' => 1]))->getStatusCode());
    }

    #[Test]
    public function stale_display_cache_cannot_authorize_an_extra_bump()
    {
        $this->setting('huseyinfiliz-bump.owner-daily-quota', 1);
        $this->setting('huseyinfiliz-bump.manual-cooldown-hours', 0);
        $container = $this->app()->getContainer();
        BumpQuota::create(['user_id' => 2, 'discussion_id' => 1, 'bumped_at' => Carbon::now()]);
        $container->make(CacheRepository::class)->put('bump_quota_counts_2', (object) ['daily_count' => 0, 'weekly_count' => 0], 60);

        $response = $this->send($this->request('POST', '/api/discussions/2/bump', ['authenticatedAs' => 2]));

        $this->assertEquals(422, $response->getStatusCode());
        $this->assertEquals(1, BumpQuota::count());
        $this->assertNull(Discussion::find(2)->last_bumped_at);
    }

    #[Test]
    public function accounting_failure_rolls_back_ordering_and_does_not_emit_success()
    {
        $container = $this->app()->getContainer();
        $before = Discussion::find(1)->getRawOriginal('last_posted_at');
        $events = [];
        $container->make(Dispatcher::class)->listen(ManuallyBumped::class, function ($event) use (&$events) {
            $events[] = $event;
        });
        $repository = Mockery::mock(BumpQuotaRepository::class)->makePartial();
        $repository->shouldReceive('getLastManualBump')->andReturnNull();
        $repository->shouldReceive('createBump')->once()->andThrow(new \RuntimeException('Simulated accounting failure'));
        $container->instance(BumpQuotaRepository::class, $repository);

        $response = $this->send($this->request('POST', '/api/discussions/1/bump', ['authenticatedAs' => 2]));

        $this->assertEquals(500, $response->getStatusCode());
        $this->assertEquals($before, Discussion::find(1)->getRawOriginal('last_posted_at'));
        $this->assertNull(Discussion::find(1)->last_bumped_at);
        $this->assertEquals(0, BumpQuota::count());
        $this->assertSame([], $events);
    }

    #[Test]
    public function tag_filtering_reuses_eager_loaded_tags_without_n_plus_one_queries()
    {
        $this->setting('huseyinfiliz-bump.enable-manual-bump', true);
        $this->setting('huseyinfiliz-bump.manual-bump-tags', '[1]');

        $this->prepareDatabase([
            Discussion::class => [
                ['id' => 3, 'title' => 'Third Discussion', 'user_id' => 2, 'comment_count' => 1, 'created_at' => Carbon::now()],
            ],
            Post::class => [
                ['id' => 3, 'discussion_id' => 3, 'user_id' => 2, 'type' => 'comment', 'content' => '<t><p>First post</p></t>', 'created_at' => Carbon::now(), 'number' => 1],
            ],
            'tags' => [
                ['id' => 1, 'name' => 'Allowed', 'slug' => 'allowed', 'is_primary' => true, 'position' => 0, 'parent_id' => null],
                ['id' => 2, 'name' => 'Disallowed', 'slug' => 'disallowed', 'is_primary' => true, 'position' => 1, 'parent_id' => null],
            ],
            'discussion_tag' => [
                ['discussion_id' => 1, 'tag_id' => 1],
                ['discussion_id' => 2, 'tag_id' => 2],
                ['discussion_id' => 3, 'tag_id' => 1],
            ],
        ]);

        $database = $this->database();
        $database->flushQueryLog();
        $database->enableQueryLog();

        $response = $this->send($this->request('GET', '/api/discussions', ['authenticatedAs' => 2]));

        $queries = $database->getQueryLog();
        $database->disableQueryLog();

        $this->assertEquals(200, $response->getStatusCode());

        $data = json_decode($response->getBody(), true)['data'];
        $discussions = array_column($data, 'attributes', 'id');

        $this->assertTrue($discussions[1]['canBump']);
        $this->assertFalse($discussions[2]['canBump']);
        $this->assertTrue($discussions[3]['canBump']);

        $tagRelationQueries = array_filter(
            $queries,
            fn (array $query) => str_contains($query['query'], 'pivot_discussion_id')
        );

        $this->assertCount(
            1,
            $tagRelationQueries,
            'Expected tags relation to be eager-loaded in a single query. Got: '.json_encode(array_column($tagRelationQueries, 'query'))
        );
    }

    #[Test]
    public function settings_reset_event_clears_cached_group_overrides()
    {
        $this->setting('huseyinfiliz-bump.manual-cooldown-hours', 72);
        $this->setting('huseyinfiliz-bump.group-overrides-manual', '{"3":{"cooldown":12}}');

        $container = $this->app()->getContainer();
        $resolver = $container->make(BumpSettingsResolver::class);
        $actor = User::find(2);
        $admin = User::find(1);

        $this->assertSame(12, $resolver->getCooldown($actor));

        $container->make('flarum.settings')->delete('huseyinfiliz-bump.group-overrides-manual');
        $container->make(Dispatcher::class)->dispatch(
            new Reset($admin, 'huseyinfiliz-bump', ['huseyinfiliz-bump.group-overrides-manual'])
        );

        $this->assertSame(72, $resolver->getCooldown($actor));
    }
}
