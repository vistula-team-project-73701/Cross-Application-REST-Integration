# Public verification

[Live browser screenshot](live-catalogues.png) shows distinct local and supplier products. [Captured API responses](live-api-results.json) record the local catalogue and backend supplier response. CRUD, filtering, 404 after deletion, health and application identity were verified over public HTTPS for both deployments. Temporary test records were deleted.

The Worker fallback was also checked locally with a supplier returning HTTP 503. The supplier was reported unavailable, and local creation and reads still succeeded.
