# Zoho Embedded App SDK — methods

Generated from the source of [zoho/embeddedApp-js-sdk](https://github.com/zoho/embeddedApp-js-sdk) at tag `1.5` by `scripts/sdk-reference.ts`. Do not edit by hand: statuses and notes live in `scripts/sdk-reference.notes.json`.

Status: `documented` — on Zoho's docs site (zohocrm.dev): a JSDoc block, from which the site is generated, in a namespace that has a page there; `source-only` — in the SDK source only, not on the site, possibly internal; `verified` — checked in a real Zoho CRM.

## `ZOHO.embeddedApp`

- **`ZOHO.embeddedApp.on()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L30) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/jssdk#init)
  - No description in the source.
- **`ZOHO.embeddedApp.init()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L33) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/jssdk#init)
  - No description in the source.

## `ZOHO.CRM.ACTION`

- **`ZOHO.CRM.ACTION.setConfig()`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L361)
  - No description in the source.
- **`ZOHO.CRM.ACTION.enableAccountAccess()`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L364)
  - No description in the source.

## `ZOHO.CRM.FUNCTIONS`

- **`ZOHO.CRM.FUNCTIONS.execute(func_name, req_data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L402) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_FUNCTIONS#execute) — Invoke a Function
  - `func_name` String — Function Name
  - `req_data` Object — Request Data
  - Returns: Promise — resolved with response of the function executed

## `ZOHO.CRM.EVENTS`

- **`ZOHO.CRM.EVENTS.dispatch(event_name, event_data)`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L430) — Sends an Event
  - `event_name` String — Event Name
  - `event_data` Object — Event Data

## `ZOHO.CRM.CONFIG`

- **`ZOHO.CRM.CONFIG.getOrgInfo()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L460) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONFIG#getOrgInfo) — get plugins configuration data
  - Returns: Promise — Resolved with Plugin Configuration
- **`ZOHO.CRM.CONFIG.getCurrentUser()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L495) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONFIG#getCurrentUser) — get Current User info
  - Returns: Promise — Resolved with User info
- **`ZOHO.CRM.CONFIG.GetCurrentEnvironment()`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L521) — get Current org info
  - Returns: Promise — Resolved with User info
- **`ZOHO.CRM.CONFIG.getUserPreference()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L672) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONFIG#getUserPreference) — get Current user's preference
  - Returns: Promise — Resolved with current user's preference

## `ZOHO.CRM.META`

- **`ZOHO.CRM.META.getFields(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L953) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getFields) — get field lables and api names
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - Returns: Promise — Resolved with data of record matching with Entity and type
- **`ZOHO.CRM.META.getModules()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L1163) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getModules) — get Modules list
  - Returns: Promise — Resolved with data of all modules
- **`ZOHO.CRM.META.getAssignmentRules(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L1217) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getAssignmentRules) — get Assignment rules details
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - Returns: Promise — Resolved with data of Assignment rules matching with Entity
- **`ZOHO.CRM.META.getLayouts(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L2726) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getLayouts) — get Layout details of a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `[config.Id]` String — layout ID.
  - Returns: Promise — Resolved with data of Assignment rules matching with Entity
- **`ZOHO.CRM.META.getRelatedList(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L2931) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getRelatedList) — get RelatedList meta info of a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - Returns: Promise — Resolved with data of Assignment rules matching with Entity
- **`ZOHO.CRM.META.getCustomViews(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3142) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_META#getCustomViews) — get Custom Views of a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `[config.Id]` String — layout ID.
  - Returns: Promise — Resolved with data of Assignment rules matching with Entity

## `ZOHO.CRM.API`

- **`ZOHO.CRM.API.addNotes(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3190) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#addNotes) — Add Notes to a record
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` Long — RecordID to associate the notes.
  - `config.Title` String — Notes Title.
  - `config.Content` String — Notes Content.
  - Returns: Promise — Resolved with notes creation status
- **`ZOHO.CRM.API.addNotesAttachment()`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3202)
  - No description in the source.
- **`ZOHO.CRM.API.coql(queryObject)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3244) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#coql) — Get records from the module through COQL query API.
  - `queryObject` Object — Config Json.
  - `queryObject.select_query` String — Select query.
  - Returns: Promise — Resolved with list of record(s) matching the query.
- **`ZOHO.CRM.API.insertRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3344) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#insertRecord) — Insert record to a modue
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.Trigger` list — The trigger input can be "workflow", "approval" or "blueprint". If the trigger is not mentioned, the workflows, approvals and blueprints related to the API will get executed. Enter the trigger value as [] to not execute the workflows
  - `config.APIData` Object — RecordID to associate the notes.
  - Returns: Promise — Resolved with response data
- **`ZOHO.CRM.API.upsertRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3426) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#upsertRecord) — Insert record or update matching existing record
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.Trigger` list — The trigger input can be "workflow", "approval" or "blueprint". If the trigger is not mentioned, the workflows, approvals and blueprints related to the API will get executed. Enter the trigger value as [] to not execute the workflows
  - `config.APIData` Object — insert json details
  - `config.duplicate_check_fields` Object — this param will update existing record,add multiple fields with comma separated
  - Returns: Promise — Resolved with response data
- **`ZOHO.CRM.API.getRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3519) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getRecord) — get all Details of a record
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `[config.approved=true]` String — To get approved record
  - Returns: Promise — Resolved with data of record matching with RecordID
- **`ZOHO.CRM.API.getBluePrint(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3592) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getBluePrint) — Get blueprint details
  - `config` object — configuration object
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - Returns: Promise — Resolved with data of record matching with RecordID
- **`ZOHO.CRM.API.updateBluePrint(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3683) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#updateBluePrint) — update blueprint details for particular record.
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `config.BlueprintData` object — blueprint data to update
  - Returns: Promise — Resolved with data of record matching with RecordID
- **`ZOHO.CRM.API.uploadFile()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3739) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#uploadFile) — upload the files in to zoho server and return appname and id
  - Returns: Promise — Resolved with data of file
- **`ZOHO.CRM.API.getFile()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3757) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getFile) — get file from file id
  - Returns: Promise — Resolved with data of file binary string
- **`ZOHO.CRM.API.getAllRecords(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3909) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getAllRecords) — get list of all records in a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `[config.sort_order]` String — To sort records. allowed values {asc|desc}
  - `[config.converted]` String — To get the list of converted records
  - `[config.approved]` String — To get the list of approved records
  - `[config.page]` String — To get the list of records from the respective pages
  - `[config.per_page]` String — To get the list of records available per page
  - Returns: Promise — Resolved with data of record matching with RecordID
- **`ZOHO.CRM.API.updateRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3960) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#updateRecord) — To update a record in a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.Trigger` list — The trigger input can be "workflow", "approval" or "blueprint". If the trigger is not mentioned, the workflows, approvals and blueprints related to the API will get executed. Enter the trigger value as [] to not execute the workflows
  - `config.APIData` String — Update Record Data.
  - Returns: Promise — Resolved with data of update Record Response
- **`ZOHO.CRM.API.deleteRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L3994) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#deleteRecord) — To delete a record from a module
  - `config` Object — Configuration Object.
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - Returns: Promise — Resolved with Response to update record
- **`ZOHO.CRM.API.searchRecord(config, page, per_page)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4037) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#searchRecord) — To retrieve the records that matches your search criteria
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefName of module
  - `config.Type` String — Allowed values "email|phone|word|criteria"
  - `config.Query` String — query String
  - `config.delay` boolean — query String
  - `page` String — Pagination - Page number
  - `per_page` String — Pagination - per page limit
  - Returns: Promise — Resolved with search result
- **`ZOHO.CRM.API.getAllActions(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4124) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getAllActions) — We can view all the available actions that can be performed on a particular record.
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefname of module
  - `config.RecordID` String — id of the particular record.
  - Returns: Promise — Resolved List of actions be the specified module record.
- **`ZOHO.CRM.API.getApprovalRecords(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4201) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getApprovalRecords) — This method is called by the one who has to approve.If it is called by others, they will get 204 response.
  - `config` object — configuration object
  - `config.type` string — Allowed values "awaiting | others_awaiting"
  - Returns: Promise — Resolved List of records for waiting the approval.
- **`ZOHO.CRM.API.getApprovalById(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4284) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getApprovalById) — To get details of the particular approval.
  - `config` object — configuration object
  - `config.id` string — id of the approval
  - Returns: Promise — Resolved details of the approval.
- **`ZOHO.CRM.API.getApprovalsHistory()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4336) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getApprovalsHistory) — View the history of records put up for approval
  - Returns: Promise — Resolved List of records for waiting the approval.
- **`ZOHO.CRM.API.approveRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4382) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#approveRecord) — approve the record
  - `config` object — configuration object
  - `config.Entity` string — SysRefName of module
  - `config.RecordID` string — id of the record.
  - `config.actionType` string — type of action Allowed values  "approve" | "delegate" | "resubmit" | "reject"
  - `config.comments` string — comments (optional)
  - `config.user` string — only for delegate
  - Returns: Promise — Resolved with the details of approval
- **`ZOHO.CRM.API.getAllUsers(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4433) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getAllUsers) — To retrieve list of users in ZohoCRM
  - `config` object — Configuration Object
  - `config.Type` String — Allowed values "AllUsers | ActiveUsers | DeactiveUsers | ConfirmedUsers | NotConfirmedUsers | DeletedUsers | ActiveConfirmedUsers | AdminUsers | ActiveConfirmedAdmins"
  - `[config.page]` number — To get the list of users from the respective pages
  - `[config.per_page]` number — To get the list of users available per page
  - Returns: Promise — Resolved List of users matching specified Type
- **`ZOHO.CRM.API.getUser(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4543) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getUser) — To retrieve list of users in ZohoCRM
  - `config` object — Configuration Object
  - `config.ID` String — UserID
  - Returns: Promise — Resolved user matching userID
- **`ZOHO.CRM.API.getRelatedRecords(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4634) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getRelatedRecords) — To retrive related list records
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `config.RelatedListName` String — SysRefName of the relatedList.
  - `[config.page]` Number — To get the list of related records from the respective page.
  - `[config.per_page]` Number — To get the list of related records available per page.
  - Returns: Promise — Resolved user matching userID
- **`ZOHO.CRM.API.updateRelatedRecords(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4670) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#updateRelatedRecords) — To update the relation between the records
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `config.RelatedListName` String — SysRefName of the relatedList.
  - `config.RelatedRecordID` String — Related Record ID
  - `config.APIData` String — Data to be updated in the related record
  - Returns: Promise — Resolved user matching userID
- **`ZOHO.CRM.API.delinkRelatedRecord(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4707) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#delinkRelatedRecord) — To delink the relation between the records
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `config.RelatedListName` String — SysRefName of the relatedList.
  - `config.RelatedRecordID` String — Related Record ID
  - Returns: Promise — Resolved user matching userID
- **`ZOHO.CRM.API.attachFile(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4754) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#attachFile) — To delink the relation between the records
  - `config` object — Configuration Object
  - `config.Entity` String — SysRefName of the module.
  - `config.RecordID` String — RecordID to associate the notes.
  - `config.File` object — File Object
  - `config.File.Name` String — File Name
  - `config.File.Content` object — File Content
  - Returns: Promise — Resolved user Upload acknowledgement
- **`ZOHO.CRM.API.getAllProfiles()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4817) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getAllProfiles) — To get all the profiles in the app
  - Returns: Promise — Resolved with all the profiles present in the app
- **`ZOHO.CRM.API.getProfile(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4901) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getProfile) — To get a particular profile's details with ProfileID as input
  - `config` Object — Configuration Object.
  - `config.ID` String — ProfileID
  - Returns: Promise — Resolved with the details of the profile for the given ProfileID
- **`ZOHO.CRM.API.updateProfile(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L4950) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#updateProfile) — To update permissions for the given ProfileID
  - `config` Object — Configuration Object.
  - `config.ID` String — ProfileID
  - `config.APIData` Object — Permission Data (PermissionID : true | false)
  - Returns: Promise — Resolved with a response message (Success or failure ) after updating the permissions
- **`ZOHO.CRM.API.getOrgVariable()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5005) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getOrgVariable) — get plugins configuration data
  - Returns: Promise — Resolved with Plugin Configuration
  - Note: Reads organization variables only: the SDK has no method that creates or updates one. Write through the REST API (`POST /crm/v8/settings/variables`), e.g. with `zrc` and a relative path, into a variable group with `source: crm` — groups of plugins refuse new variables.

## `ZOHO.CRM.UI`

- **`ZOHO.CRM.UI.Resize(dimensions)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5033) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI#Resize) — Resize Widget to the given dimensions
  - `dimensions` Object — Dimension of Dialer.
  - `dimensions.height` Integer — Height in px
  - `dimensions.width` Integer — Width in px
  - Returns: Promise — resolved with true | false

## `ZOHO.CRM.UI.Dialer`

- **`ZOHO.CRM.UI.Dialer.maximize()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5053) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Dialer#maximize) — maximizes the CallCenter Window
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Dialer.minimize()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5067) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Dialer#minimize) — minimize the CallCenter Window
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Dialer.notify()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5081) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Dialer#notify) — notify The user with an audible sound
  - Returns: Promise — resolved with true | false

## `ZOHO.CRM.UI.Record`

- **`ZOHO.CRM.UI.Record.open(data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5108) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Record#open) — Open DetailPage of the specified Record
  - `data` object — Configuration Object
  - `data.Entity` String — SysRefName of the module.
  - `data.RecordID` String — RecordID to open
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Record.edit(data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5138) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Record#edit) — open EditPage of the specified Record
  - `data` object — Configuration Object
  - `data.Entity` String — SysRefName of the module.
  - `data.RecordID` String — RecordID to open
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Record.create(data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5167) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Record#create) — Open CreatePage of the specified Record
  - `data` object — Configuration Object
  - `data.Entity` String — SysRefName of the module.
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Record.populate(RecordData)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5195) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Record#populate) — Populate the given data in the entity form
  - `RecordData` object — @returns {Promise} resolved with true | false
  - Returns: Promise — resolved with true | false

## `ZOHO.CRM.UI.Popup`

- **`ZOHO.CRM.UI.Popup.close()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5223) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Popup#close) — Close Widget Popup
  - Returns: Promise — resolved with true | false
- **`ZOHO.CRM.UI.Popup.closeReload()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5245) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Popup#closeReload) — Close Widget Popup and reload the View
  - Returns: Promise — resolved with true | false

## `ZOHO.CRM.UI.Widget`

- **`ZOHO.CRM.UI.Widget.open()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5282) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_UI_Widget#open) — open a WebTab Widget with custom onLoad Data
  - Returns: Promise — resolved with true | false

## `ZOHO.CRM.HTTP`

- **`ZOHO.CRM.HTTP.get(request)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5375) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_HTTP#get) — Invoke  HTTP get
  - `request` Object — Request Object
  - `request.params` Object — Request Params
  - `request.headers` Object — Request Headers
  - Returns: Promise — resolved with response of the initiated request
- **`ZOHO.CRM.HTTP.post(request)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5419) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_HTTP#post) — Invoke HTTP post
  - `request` Object — Request Object
  - `request.params` Object — Request Params
  - `request.headers` Object — Request Headers
  - `request.body` Object — Request Body
  - Returns: Promise — resolved with response of the initiated request
- **`ZOHO.CRM.HTTP.put(request)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5476) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_HTTP#put) — Invoke HTTP put
  - `request` Object — Request Object
  - `request.params` Object — Request Params
  - `request.headers` Object — Request Headers
  - `request.body` Object — Request Body
  - Returns: Promise — resolved with response of the initiated request
- **`ZOHO.CRM.HTTP.patch(request)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5525) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_HTTP#patch) — Invoke HTTP patch
  - `request` Object — Request Object
  - `request.params` Object — Request Params
  - `request.headers` Object — Request Headers
  - `request.body` Object — Request Body
  - Returns: Promise — resolved with response of the initiated request
- **`ZOHO.CRM.HTTP.delete(request)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5565) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_HTTP#delete) — Invoke HTTP delete
  - `request` Object — Request Object
  - `request.params` Object — Request Params
  - `request.headers` Object — Request Headers
  - `request.body` Object — Request Body
  - Returns: Promise — resolved with response of the initiated request

## `ZOHO.CRM.CONNECTOR`

- **`ZOHO.CRM.CONNECTOR.invokeAPI(nameSpace, data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5660) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONNECTOR#invokeAPI) — Invokes Connector API
  - `nameSpace` String — NameSpace of Connector API to invoke
  - `data` Object — Connector API Data
  - `data.VARIABLES` Object — Dynamic Data represented by placeholders in connectorAPI
  - `data.CONTENT_TYPE` Object — ContentType - multipart for multipart request
  - `data.PARTS` Array — For multipart request provide parts config here
  - `data.FILE` Object — To include a file in your multipart request
  - Returns: Promise — resolved with response of the Connector API
- **`ZOHO.CRM.CONNECTOR.authorize(nameSpace)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5674) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONNECTOR#authorize) — Prompts the Connector Authorize window
  - `nameSpace` String — NameSpace of Connector to authorize
  - Returns: Promise — resolved with true on successful Authorization

## `ZOHO.CRM.CONNECTION`

- **`ZOHO.CRM.CONNECTION.invoke(conn_name, req_data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5746) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_CONNECTION#invoke) — Invoke a Connection
  - `conn_name` String — Connection Name
  - `req_data` Object — Request Data
  - `req_data.url` String — Request url
  - `[req_data.method=GET]` String — request method
  - `[req_data.parameters]` Object — Request parameters
  - `[req_data.headers]` Object — Request headers
  - `req_data.param_type` Integer — Request parameter type - 1 for params, 2 for payload
  - Returns: Promise — resolved with response of the connection made
  - Note: In Zoho CRM the promise resolves with `{ code, details: { statusMessage } }`, the service's body in `statusMessage` — unwrap it, and accept both a JSON string and an object there. One connection holds the scopes of one service.

## `ZOHO.CRM.WIZARD`

- **`ZOHO.CRM.WIZARD.post(record_data)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5780) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_WIZARD#post) — Send data to wizard
  - `record_data` Object — Field data to be set to the record in wizard
  - Returns: Promise — resolved when the data is set to the record in wizard

## `ZOHO.CRM.BLUEPRINT`

- **`ZOHO.CRM.BLUEPRINT.proceed()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5800) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_BLUEPRINT#proceed) — perform blueprint transition to move to next state.
  - Returns: Promise — resolved when blueprint moved to next state

## `zrc`

- **`zrc.get(path, [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5862) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.post(path, [body], [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5869) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[body]` any — request body
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.put(path, [body], [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5877) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[body]` any — request body
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.patch(path, [body], [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5885) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[body]` any — request body
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.delete(path, [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5893) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.options(path, [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5900) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.head(path, [requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5907) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `path` string — path to make call
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
- **`zrc.request([requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5914) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: Promise<ZrcResponse>
  - Note: A relative path starting with `/crm/` (API v7 or later) calls the CRM as the signed-in user, without a connection and without its scopes. Read a `File` into memory (`await file.arrayBuffer()`) before sending it: a `File` from the picker fails with `net::ERR_ACCESS_DENIED`. The same holds for `zrc.get`, `post` and the other methods. A list that finds nothing may answer `204` with an empty `data` (`GET /crm/v8/settings/variables` in an org without variables): treat an empty answer as an empty list. A failed request rejects with `{ error, request, response }`, not the documented `details`: read the status from `response.status` and Zoho's error from `response.data`, and log the raw rejection.
- **`zrc.createInstance([requestConfig])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L5920) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)
  - `[requestConfig]` ZrcRequestConfig — Optional request configuration
  - Returns: CustomZrc

## `ZDK.Client`

- **`ZDK.Client.sendResponse(request_uuid, [data])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L6887) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#sendResponse) — Send response to Client Script
  - `request_uuid` String — unique id received in 'NotifyAndWait' event of the flyout widget
  - `[data]` Any — response to be passed
- **`ZDK.Client.notify()`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L6896)
  - No description in the source.
- **`ZDK.Client.showMessage(message, options)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L6925) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#showMessage) — Note: The presence of an active loader restricts the availability of other pop-ups. Image Markdown not supported for showMessage.
  - `message` String — text to be displayed
  - `options` Object= — message options
  - `[options.type=info]` ('info' | 'error' | 'warning' | 'success') — type of message
- **`ZDK.Client.showConfirmation(message, [accept_message=Yes, Proceed], [reject_message=Cancel])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L6954) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#showConfirmation) — Note: The presence of an active loader restricts the availability of other pop-ups.
  - `message` String — text to be displayed
  - `[accept_message=Yes, Proceed]` String — accept button message
  - `[reject_message=Cancel]` String — reject button message
  - Returns: Boolean — confirmation response
- **`ZDK.Client.showAlert(message, [heading], [accept_message=Okay])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L6989) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#showAlert) — Note: The presence of an active loader restricts the availability of other pop-ups.
  - `message` String — primary text to be displayed
  - `[heading]` String — heading to be displayed
  - `[accept_message=Okay]` String — accept button message
- **`ZDK.Client.getInput(options, [heading], [accept_message=Okay], [reject_message=Cancel])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L7041) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#getInput) — Note: The presence of an active loader restricts the availability of other pop-ups.
  - `options` Object — @param {Array<{ type: 'text' | 'number' | 'textarea' | 'picklist' | 'multiselectpicklist'}>} [options.type = 'text'] - Max Value Limit
  - `[options.label]` String — label for input field
  - `[options.default_value]` (String | Array) — multiselectpicklist accepts array of Strings, others accept String as default value
  - `[heading]` String — Heading
  - `[accept_message=Okay]` String — accept button message
  - `[reject_message=Cancel]` String — reject button message
  - Returns: Object — Get input response
- **`ZDK.Client.openPopup(config, [data])`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L7189) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#openPopup) — Note: The presence of an active loader restricts the availability of other pop-ups.
  - `config` Object — @param {String} config.api_name - api name of the widget(Custom Button type)
  - `config.type` String — widget
  - `[config.header=${widget name}]` String — header for the popup
  - `[config.close_icon=true]` Boolean — toggle close icon
  - `[config.close_on_escape=false]` Boolean — toggle close on Esc key
  - `[config.animation_type=1]` (1 | 2 | 3 | 4 | 5 | 6) — define the animation style of the popup
  - `[config.height='70vh']` ('200px' | '20vh') — popup height
  - `[config.width='60vw']` ('500px' | '50vw') — popup width
  - `[config.top='0']` ('0' | '20px' | 'center') — popup offset > top
  - `[config.left='center']` ('0' | '20px' | 'center') — popup offset > left
  - `[config.bottom]` ('0' | '20px' | 'center') — popup offset > bottom (overrides top property)
  - `[config.right]` ('0' | '20px' | 'center') — popup offset > right (overrides left property)
  - `[data]` any — data to be passed as <a href="https://help.zwidgets.com/help/v1.2/index.html" target='_blank'>'PageLoad'</a> event data in Widget
  - Returns: object | string | number | boolean — Response from widget's <a href="https://help.zwidgets.com/help/v1.2/$Client.html#.close" target='_blank'>$Client.close()</a>
- **`ZDK.Client.showLoader(config)`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L7240) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#showLoader) — Note: The presence of an active loader restricts the availability of other pop-ups.
  - `config` Object — @param {('page')} [config.type = 'page'] - type of loader
  - `[config.template = 'standard']` ('spinner' | 'vertical-bar' | 'standard') — templates of loader (Note: spinner and vertical bar can be used when invoking time consuming APIs)
  - `[config.message = null]` ('String') — message to be displayed
- **`ZDK.Client.hideLoader()`** — `documented` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L7278) · [docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZDK_Client#hideLoader)

## `$Client`

- **`$Client.close([response])`** — `source-only` · [source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L7302) — Close the Widget as rendered progrmatically through openPopup/Flyout.
  - `[response]` Any — response to be passed to the widget opened source
