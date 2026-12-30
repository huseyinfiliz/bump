<?php

namespace HuseyinFiliz\Bump\Listeners;

use Flarum\Settings\Event\Reset;
use HuseyinFiliz\Bump\Repository\BumpQuotaRepository;
use HuseyinFiliz\Bump\Services\BumpSettingsResolver;

/**
 * Clears Bump caches when extension settings are reset from the admin panel.
 */
class HandleSettingsReset
{
    public function __construct(
        protected BumpSettingsResolver $resolver,
        protected BumpQuotaRepository $repository
    ) {
    }

    public function handle(Reset $event): void
    {
        $appliesToBump = $event->extensionId === 'huseyinfiliz-bump';

        if (! $appliesToBump) {
            foreach ($event->keys as $key) {
                if (str_starts_with($key, 'huseyinfiliz-bump.')) {
                    $appliesToBump = true;
                    break;
                }
            }
        }

        if (! $appliesToBump) {
            return;
        }

        $this->resolver->clearCache();
        $this->repository->invalidateStatsCache();
    }
}
