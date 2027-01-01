function normalizeText(str = "") {
  return str
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function verifyEvidence(rawText, analysis) {
  const source = normalizeText(rawText);
  const confirmed = [];
  const unclear = [];
  let verifiedCount = 0;
  let flaggedCount = 0;

  for (const entry of analysis.confirmed) {
    const quote = normalizeText(entry.evidence);
    const isVerified = quote.length > 0 && source.includes(quote);

    if (isVerified) {
      verifiedCount += 1;
      confirmed.push({ ...entry, verified: true });
    } else {
      // Never show an unverified claim as Confirmed — downgrade for human review
      flaggedCount += 1;
      unclear.push({
        item: entry.item,
        evidence: entry.evidence,
        reason: "Quote could not be matched verbatim in the original request. Please verify manually.",
        verified: false,
      });
    }
  }

  for (const entry of analysis.unclear) {
    const quote = normalizeText(entry.evidence);
    const isVerified = quote.length > 0 && source.includes(quote);

    if (isVerified) {
      verifiedCount += 1;
    } else {
      flaggedCount += 1;
    }

    unclear.push({ ...entry, verified: isVerified });
  }

  return {
    ...analysis,
    confirmed,
    unclear,
    verificationSummary: {
      totalChecked: verifiedCount + flaggedCount,
      verifiedCount,
      flaggedCount,
    },
  };
}

