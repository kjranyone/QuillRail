CREATE TABLE `theme_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `theme_settings_key_unique` ON `theme_settings` (`key`);--> statement-breakpoint
ALTER TABLE `users` ADD `password` text;