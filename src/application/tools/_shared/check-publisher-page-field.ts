/**
 * Shared zod field for ad-discovery ``check_publisher_page``.
 *
 * Create defaults to false when omitted. Update omits leave the stored value
 * alone. Only valid on ad-discovery targets.
 */
import { z } from "zod";

const CHECK_PUBLISHER_PAGE_DESCRIPTION =
  "Ad discovery only. When true, the publisher page itself is analysed fully " +
  "(AI, client rules, classification, behavioural tags) in addition to " +
  "reputation and antivirus. When false (create default), the publisher page " +
  "still gets reputation and antivirus and screenshot/HTML are still saved, " +
  "but AI analysis, client rules, classification and behavioural tags are " +
  "skipped on that page. Ads found on the page and their landing pages are " +
  "ALWAYS checked fully. Existing campaigns stay true until changed. " +
  "Rejected with 422 outside ad discovery.";

export const checkPublisherPageField = z
  .boolean()
  .optional()
  .describe(`${CHECK_PUBLISHER_PAGE_DESCRIPTION} Omit on create to leave it false.`);

export const checkPublisherPageUpdateField = z
  .boolean()
  .optional()
  .describe(
    `${CHECK_PUBLISHER_PAGE_DESCRIPTION} Omitting the field leaves the ` +
      "campaign's current setting unchanged."
  );
