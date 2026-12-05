# docs:api:show

Prints one operation: method and path, service, scopes, parameters, the request body two levels
deep (required fields, allowed values), and each answer with the error codes the spec lists for it.
For the CRM it adds the path to Zoho's own markdown of the operation, with the full schemas.

- **Writes to Zoho:** no. **Writes locally:** the index cache. **Needs login:** no.

## When to use

After `docs:api:search` gave the operation id. Name the scopes to the person when the call goes
through a connection, and handle the listed error codes. `--service <name>` is needed when the id
exists in several services (Books and Inventory share many); `--json` prints the operation as JSON.

## Side effects

- An id that is not found stops the command; find it with `docs:api:search`.
- Error codes come from the spec's examples and error schemas, so they can be incomplete; a code
  Zoho really answers that the spec lacks belongs in `findings/`.
