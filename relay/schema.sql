CREATE TABLE `links` (
	`code` text NOT NULL,
	`id` text NOT NULL,
	`pub` text NOT NULL,
	`inbox` text NOT NULL,
	`outbox` text,
	`seen` integer NOT NULL,
	PRIMARY KEY(`code`, `id`)
);
--> statement-breakpoint
CREATE INDEX `link_age` ON `links` (`seen`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`pub` text NOT NULL,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `room_age` ON `rooms` (`seen`);