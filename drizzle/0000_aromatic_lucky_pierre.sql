CREATE TABLE `analyses` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `analyses_project_idx` ON `analyses` (`project_id`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_email` text NOT NULL,
	`name` text NOT NULL,
	`topic` text NOT NULL,
	`domain` text,
	`country` text NOT NULL,
	`language` text NOT NULL,
	`business_type` text NOT NULL,
	`audience` text NOT NULL,
	`goal` text NOT NULL,
	`articles_per_week` integer NOT NULL,
	`status` text DEFAULT 'ready' NOT NULL,
	`mode` text DEFAULT 'demo' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `projects_owner_idx` ON `projects` (`owner_email`);--> statement-breakpoint
CREATE INDEX `projects_updated_idx` ON `projects` (`updated_at`);