const PUBLISH_STATUS = {
    DRAFT: "draft",
    SCHEDULED: "scheduled",
    PUBLISHED: "published",
    NONE: "",
};

function getPublishAtField(collection) {
    if (!collection || !collection.fields) {
        return null;
    }
    return collection.fields.find((f) => f.name === "publishAt");
}

function parsePublishAt(publishAt) {
    if (!publishAt) {
        return null;
    }
    if (typeof publishAt === "string") {
        const date = new Date(publishAt);
        if (!isNaN(date.getTime())) {
            return date;
        }
    }
    if (publishAt instanceof Date) {
        return publishAt;
    }
    return null;
}

function getPublishStatus(record, collection, now = new Date()) {
    const publishAtField = getPublishAtField(collection);
    if (!publishAtField) {
        return PUBLISH_STATUS.NONE;
    }

    const publishAt = parsePublishAt(record?.publishAt);
    if (!publishAt) {
        return PUBLISH_STATUS.DRAFT;
    }

    if (publishAt > now) {
        return PUBLISH_STATUS.SCHEDULED;
    }

    return PUBLISH_STATUS.PUBLISHED;
}

function getPublishStatusLabel(status) {
    switch (status) {
        case PUBLISH_STATUS.DRAFT:
            return "Draft";
        case PUBLISH_STATUS.SCHEDULED:
            return "Scheduled";
        case PUBLISH_STATUS.PUBLISHED:
            return "Published";
        default:
            return "";
    }
}

function getPublishStatusBadgeClass(status) {
    switch (status) {
        case PUBLISH_STATUS.DRAFT:
            return "label muted";
        case PUBLISH_STATUS.SCHEDULED:
            return "label warning";
        case PUBLISH_STATUS.PUBLISHED:
            return "label success";
        default:
            return "label";
    }
}

function getPublishStatusHint(status) {
    switch (status) {
        case PUBLISH_STATUS.DRAFT:
            return "Not visible in public APIs";
        case PUBLISH_STATUS.SCHEDULED:
            return "Will be visible at the scheduled time";
        case PUBLISH_STATUS.PUBLISHED:
            return "Visible in public APIs";
        default:
            return "";
    }
}

function hasPublishCapability(collection) {
    return collection?.type === "base" && !!getPublishAtField(collection);
}

const testCollectionBaseWithField = {
    type: "base",
    fields: [
        { name: "id" },
        { name: "title" },
        { name: "publishAt" },
    ],
};

const testCollectionBaseWithoutField = {
    type: "base",
    fields: [
        { name: "id" },
        { name: "title" },
    ],
};

const testCollectionAuth = {
    type: "auth",
    fields: [
        { name: "id" },
        { name: "email" },
        { name: "publishAt" },
    ],
};

const now = new Date();
const futureTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const pastTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);

let passed = 0;
let failed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`✓ PASS: ${message}`);
        passed++;
    } else {
        console.log(`✗ FAIL: ${message}`);
        failed++;
    }
}

console.log("=");
console.log("Running publishStatus helper tests...");
console.log("=");

assert(hasPublishCapability(testCollectionBaseWithField) === true, "hasPublishCapability: base collection with publishAt field");
assert(hasPublishCapability(testCollectionBaseWithoutField) === false, "hasPublishCapability: base collection without publishAt field");
assert(hasPublishCapability(testCollectionAuth) === false, "hasPublishCapability: auth collection with publishAt field");
assert(hasPublishCapability(null) === false, "hasPublishCapability: null collection");

assert(getPublishStatus({ publishAt: "" }, testCollectionBaseWithField, now) === PUBLISH_STATUS.DRAFT, "getPublishStatus: empty publishAt -> draft");
assert(getPublishStatus({ publishAt: null }, testCollectionBaseWithField, now) === PUBLISH_STATUS.DRAFT, "getPublishStatus: null publishAt -> draft");
assert(getPublishStatus({ publishAt: undefined }, testCollectionBaseWithField, now) === PUBLISH_STATUS.DRAFT, "getPublishStatus: undefined publishAt -> draft");

assert(getPublishStatus({ publishAt: futureTime }, testCollectionBaseWithField, now) === PUBLISH_STATUS.SCHEDULED, "getPublishStatus: future publishAt -> scheduled");
assert(getPublishStatus({ publishAt: futureTime.toISOString() }, testCollectionBaseWithField, now) === PUBLISH_STATUS.SCHEDULED, "getPublishStatus: future ISO string publishAt -> scheduled");

assert(getPublishStatus({ publishAt: now }, testCollectionBaseWithField, now) === PUBLISH_STATUS.PUBLISHED, "getPublishStatus: current publishAt -> published");
assert(getPublishStatus({ publishAt: pastTime }, testCollectionBaseWithField, now) === PUBLISH_STATUS.PUBLISHED, "getPublishStatus: past publishAt -> published");
assert(getPublishStatus({ publishAt: pastTime.toISOString() }, testCollectionBaseWithField, now) === PUBLISH_STATUS.PUBLISHED, "getPublishStatus: past ISO string publishAt -> published");

assert(getPublishStatus({ publishAt: "" }, testCollectionBaseWithoutField, now) === PUBLISH_STATUS.NONE, "getPublishStatus: collection without publishAt field -> none");
assert(getPublishStatus({ publishAt: futureTime }, testCollectionAuth, now) === PUBLISH_STATUS.NONE, "getPublishStatus: auth collection -> none");

assert(getPublishStatusLabel(PUBLISH_STATUS.DRAFT) === "Draft", "getPublishStatusLabel: draft");
assert(getPublishStatusLabel(PUBLISH_STATUS.SCHEDULED) === "Scheduled", "getPublishStatusLabel: scheduled");
assert(getPublishStatusLabel(PUBLISH_STATUS.PUBLISHED) === "Published", "getPublishStatusLabel: published");
assert(getPublishStatusLabel(PUBLISH_STATUS.NONE) === "", "getPublishStatusLabel: none");

assert(getPublishStatusBadgeClass(PUBLISH_STATUS.DRAFT) === "label muted", "getPublishStatusBadgeClass: draft");
assert(getPublishStatusBadgeClass(PUBLISH_STATUS.SCHEDULED) === "label warning", "getPublishStatusBadgeClass: scheduled");
assert(getPublishStatusBadgeClass(PUBLISH_STATUS.PUBLISHED) === "label success", "getPublishStatusBadgeClass: published");
assert(getPublishStatusBadgeClass(PUBLISH_STATUS.NONE) === "label", "getPublishStatusBadgeClass: none");

assert(getPublishStatusHint(PUBLISH_STATUS.DRAFT) === "Not visible in public APIs", "getPublishStatusHint: draft");
assert(getPublishStatusHint(PUBLISH_STATUS.SCHEDULED) === "Will be visible at the scheduled time", "getPublishStatusHint: scheduled");
assert(getPublishStatusHint(PUBLISH_STATUS.PUBLISHED) === "Visible in public APIs", "getPublishStatusHint: published");
assert(getPublishStatusHint(PUBLISH_STATUS.NONE) === "", "getPublishStatusHint: none");

console.log("=");
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log("=");

process.exit(failed > 0 ? 1 : 0);
