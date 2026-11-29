# Connections

## One connection cannot hold scopes of two services

- **Observed:** 2026-11-28, EU sandbox org, creating a connection for a widget that calls both
  Zoho CRM and Zoho WorkDrive (ZO-TL-2)
- **Spec says:** not documented
- **Actually:** the connection form in Zoho CRM takes the scopes of one service; a connection with
  CRM and WorkDrive scopes together could not be created. Two connections, one per service, worked
- **In our code:** nothing yet
