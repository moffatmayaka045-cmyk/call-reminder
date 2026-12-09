const {initializeApp} = require("firebase-admin/app");
const {getFirestore, Timestamp, FieldValue} = require("firebase-admin/firestore");
const {getMessaging} = require("firebase-admin/messaging");
const {onSchedule} = require("firebase-functions/v2/scheduler");
const {logger} = require("firebase-functions");

initializeApp();

const db = getFirestore();
const messaging = getMessaging();
const LEASE_MILLISECONDS = 2 * 60 * 1000;

exports.sendDueReminders = onSchedule(
  {schedule: "every 1 minutes", timeZone: "UTC", region: "europe-west1"},
  async () => {
    const now = Date.now();
    const due = await db.collectionGroup("reminders")
      .where("status", "==", "pending")
      .where("pushSent", "==", false)
      .where("at", "<=", now)
      .get();

    for (const reminder of due.docs) {
      const owner = reminder.ref.parent.parent;
      if (!owner) continue;

      const claimed = await db.runTransaction(async (transaction) => {
        const fresh = await transaction.get(reminder.ref);
        if (!fresh.exists) return false;
        const data = fresh.data();
        if (data.status !== "pending" || data.at > now || data.pushSent === true) return false;
        const claimedAt = data.pushClaimedAt?.toMillis?.() || 0;
        if (claimedAt && now - claimedAt < LEASE_MILLISECONDS) return false;

        transaction.update(reminder.ref, {pushClaimedAt: Timestamp.fromMillis(now)});
        return true;
      });
      if (!claimed) continue;

      try {
        const tokenSnapshot = await owner.collection("pushTokens").get();
        const tokenDocs = tokenSnapshot.docs.filter((doc) => typeof doc.data().token === "string");
        if (!tokenDocs.length) {
          await reminder.ref.update({
            pushSent: true,
            pushDeferred: true,
            pushClaimedAt: FieldValue.delete(),
          });
          continue;
        }

        const data = reminder.data();
        let successCount = 0;
        for (let start = 0; start < tokenDocs.length; start += 500) {
          const batch = tokenDocs.slice(start, start + 500);
          const response = await messaging.sendEachForMulticast({
            tokens: batch.map((doc) => doc.data().token),
            notification: {
              title: `Callback reminder: ${data.name || "Customer"}`,
              body: "It’s time to call your customer.",
            },
            webpush: {headers: {Urgency: "high"}},
            data: {
              reminderId: reminder.id,
              userId: owner.id,
            },
          });
          successCount += response.successCount;

          const invalidTokens = [];
          response.responses.forEach((result, index) => {
            const code = result.error?.code;
            if (code === "messaging/invalid-registration-token" ||
                code === "messaging/registration-token-not-registered") {
              invalidTokens.push(batch[index].ref.delete());
            }
          });
          if (invalidTokens.length) await Promise.all(invalidTokens);
        }

        if (!successCount) throw new Error(`No push tokens accepted reminder ${reminder.id}`);

        await db.runTransaction(async (transaction) => {
          const fresh = await transaction.get(reminder.ref);
          if (!fresh.exists) return;
          const latest = fresh.data();
          if (latest.status === "pending" && latest.at <= now) {
            transaction.update(reminder.ref, {
              pushSent: true,
              pushDeferred: false,
              pushClaimedAt: FieldValue.delete(),
            });
          }
        });
      } catch (error) {
        try {
          await reminder.ref.update({pushClaimedAt: FieldValue.delete()});
        } catch (releaseError) {
          logger.error("Could not release a callback reminder claim", {
            reminderId: reminder.id,
            userId: owner.id,
            error: releaseError,
          });
        }
        logger.error("Failed to send a callback reminder", {
          reminderId: reminder.id,
          userId: owner.id,
          error,
        });
      }
    }
  },
);
