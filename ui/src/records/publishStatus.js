window.app = window.app || {};
window.app.records = window.app.records || {};

const PUBLISH_STATUS = {
    DRAFT: "draft",
    SCHEDULED: "scheduled",
    PUBLISHED: "published",
    NONE: "",
};

window.app.records.PUBLISH_STATUS = PUBLISH_STATUS;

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

function createStatusBadge(status) {
    if (!status || status === PUBLISH_STATUS.NONE) {
        return null;
    }

    return t.span(
        {
            className: getPublishStatusBadgeClass(status),
            ariaLabel: app.attrs.tooltip(getPublishStatusHint(status), "top"),
        },
        getPublishStatusLabel(status),
    );
}

window.app.records.getPublishStatus = getPublishStatus;
window.app.records.getPublishStatusLabel = getPublishStatusLabel;
window.app.records.getPublishStatusBadgeClass = getPublishStatusBadgeClass;
window.app.records.getPublishStatusHint = getPublishStatusHint;
window.app.records.hasPublishCapability = hasPublishCapability;
window.app.records.createStatusBadge = createStatusBadge;
