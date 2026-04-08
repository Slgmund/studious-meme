CREATE TABLE `apiKeys` (
	`id` varchar(64) NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`keyHash` varchar(255) NOT NULL,
	`name` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastUsedAt` timestamp,
	CONSTRAINT `apiKeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `apiKeys_keyHash_unique` UNIQUE(`keyHash`)
);
--> statement-breakpoint
CREATE TABLE `renderJobs` (
	`id` varchar(64) NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`videoFileKeys` text NOT NULL,
	`audioFileKey` varchar(255),
	`bgmFileKey` varchar(255),
	`keepOriginalAudio` boolean NOT NULL DEFAULT false,
	`mainAudioVolume` decimal(3,2) NOT NULL DEFAULT '1.0',
	`bgmVolume` decimal(3,2) NOT NULL DEFAULT '0.5',
	`bgmFadeIn` boolean NOT NULL DEFAULT false,
	`bgmFadeOut` boolean NOT NULL DEFAULT false,
	`bgmStartOffset` decimal(8,2) NOT NULL DEFAULT '0',
	`captionStyle` text NOT NULL,
	`quality` enum('standard','high') NOT NULL DEFAULT 'standard',
	`outputFileKey` varchar(255),
	`outputUrl` text,
	`downloadToken` varchar(64),
	`downloadTokenExpiry` timestamp,
	`webhookUrl` text,
	`webhookSent` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	`errorMessage` text,
	CONSTRAINT `renderJobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastActivityAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`expiresAt` timestamp NOT NULL,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
