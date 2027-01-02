<?php

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\Builder;

return [
    'up' => function (Builder $schema) {
        $schema->table('user_bump_quota', function (Blueprint $table) {
            // Add index for cooldown queries (per discussion)
            $table->index(['discussion_id', 'bumped_at']);
        });
    },
    'down' => function (Builder $schema) {
        // InnoDB may have replaced the foreign key's implicit index with the composite index.
        if (in_array($schema->getConnection()->getDriverName(), ['mysql', 'mariadb'], true)
            && ! $schema->hasIndex('user_bump_quota', ['discussion_id'])) {
            $schema->table('user_bump_quota', function (Blueprint $table) {
                $table->index('discussion_id');
            });
        }

        $schema->table('user_bump_quota', function (Blueprint $table) {
            $table->dropIndex(['discussion_id', 'bumped_at']);
        });
    }
];
