# Private media storage: controlled rollout

This change keeps existing base64 content readable, and introduces verified content-addressed pointers to a **private** Storage bucket. It does not create, expose or delete production files, change approval state, or enable social publication. A pointer is only written after downloading and verifying the SHA-256 digest of the stored bytes.

## Preconditions
- Inventory all writers to `vierdaagse_social_media`, including external image-bank importers, and validate preview, render, approval, scheduled publishing and signed publishing endpoints against both inline and pointer values.
- Back up the current database, independently validate restoreability, and retain the original media until a verified object backup and restore plan exist. Database backups do not include Storage file contents.
- In the existing Supabase project create a private `vierdaagse-social-media` bucket. Provision a dedicated non-human Auth identity with access confined to this bucket. **No service-role key** and no public bucket. Audit existing authenticated-role policies in the shared project before creating the account; if the identity would gain unrelated application access, use a separately scoped storage solution instead.
- Storage RLS should grant the dedicated user's exact immutable UID SELECT and INSERT on `storage.objects` only for `bucket_id = 'vierdaagse-social-media'` and names matching `^objects/[a-f0-9]{64}$`. No UPDATE or DELETE is needed. Confirm unrelated users (including anon) cannot read, write or list the bucket. Create policies through a reviewed database migration generated with Supabase CLI. Validate login, upload and download in a non-production environment.
- Set `VIERDAAGSE_STORAGE_EMAIL` and `VIERDAAGSE_STORAGE_PASSWORD` as server-only secrets. Do not put secret values in Git, the frontend, logs, or chat. Leave `SOCIAL_MEDIA_OBJECT_WRITES` unset for the first deployment; old and new readers are compatible but new writes still use inline base64.

## Migration (only after approval)
1. Pause publishing and competing imports/writes. Deploy the dual-reader implementation and exercise existing content and signed publishing endpoints without making an actual external post. Test failure and immutable objects in staging.
2. Set `SOCIAL_MEDIA_OBJECT_WRITES=1` for the tested deployment. Verify a new write creates a private object and a valid pointer. Keep the prior app's code available, but don't roll back to it while pointers exist.
3. In a trusted terminal, use the same server-only configuration and run `node scripts/social-media-migrate.mjs --limit=10` for a dry run. The script prints counts, never bytes or credentials.
4. After the explicit operator gate, use `SOCIAL_MEDIA_MIGRATION_CONFIRMED=1 node scripts/social-media-migrate.mjs --apply --limit=10`. Re-run in small batches until the dry run is empty. The studio lock prevents concurrent cooperating workers; a timestamp comparison protects against stale row replacement. Pause non-cooperating writers first. Every pointer is verified before it replaces inline base64. Existing approval hashes, IDs, MIME fields and publishing state are left unchanged.
5. Verify the record count, all object digests, previews, scheduled posts and a restore drill. Keep publishing off until all tests pass. Monitor DB physical space (MVCC dead tuples may mean disk space does not immediately shrink; do not run disruptive VACUUM FULL as part of this migration). Regularly back up Storage separately, including the objects referenced by the database.

## Rollback
Disable object writes, pause all writers and publishing. Run `node scripts/social-media-migrate.mjs --rollback --limit=10` then, once approved, `SOCIAL_MEDIA_MIGRATION_CONFIRMED=1 node scripts/social-media-migrate.mjs --apply --rollback --limit=10` until there are no pointers. This verifies every object before converting it back to inline base64. Only then is deploying a legacy reader safe. Keep all Storage objects; cleanup requires a separate retention decision.

## Cost
This is a storage and scaling optimisation, not a reduction in paid compute. Verify included Storage capacity and egress before enabling it.
