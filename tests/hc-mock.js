// v2.123.0+ (H1, H5): the Health Connect stand-in from tests/v21140.spec.js, shared. phoneId = the id Health Connect gives the
// phone's own step records (on JC's tester phone: com.android.healthconnect.phone.<hash>); noRecords = nothing shared yet.
export const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export async function phone(page, prio, phoneId = "android", noRecords = false) {
  await page.addInitScript(([prio, phoneId, noRecords]) => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true }));
    localStorage.setItem("lc_steps_device", JSON.stringify({ source: "healthConnect", person: "jc" }));
    const mid = new Date(); mid.setHours(0, 0, 0, 0);
    const y = new Date(mid); y.setDate(y.getDate() - 1);
    window.__hcs = { prio, calls: 0, records: [
      { o: phoneId, s: mid.getTime(), e: Date.now(), n: 3944 },                                   // the phone counts itself
      { o: "com.sec.android.app.shealth", s: mid.getTime(), e: Date.now(), n: 2000 },               // Samsung Health, same hours
      { o: "com.sec.android.app.shealth", s: y.getTime() + 9 * 3600e3, e: y.getTime() + 10 * 3600e3, n: 5000 },   // yesterday
    ] };
    if (noRecords) window.__hcs.records = [];
    const top = (rs) => { for (const o of window.__hcs.prio) { const m = rs.filter((r) => r.o === o); if (m.length) return m; } return []; };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true, platform: "android" }),
      checkAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [], writeAuthorized: [], writeDenied: [] }),
      requestAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [] }),
      queryAggregated: async (q) => {
        window.__hcs.calls++;
        // like the plugin: 24-hour buckets from the start instant; each bucket = the top-priority app's records in it
        const s = new Date(q.startDate).getTime(), e = new Date(q.endDate).getTime(), out = [];
        for (let b = s; b < e; b += 864e5) {
          const be = Math.min(b + 864e5, e), rs = window.__hcs.records.filter((r) => r.s < be && r.e > b);
          if (rs.length) out.push({ startDate: new Date(b).toISOString(), endDate: new Date(be).toISOString(), value: top(rs).reduce((a, r) => a + r.n, 0), unit: "count" });
        }
        return { samples: out };
      },
      readSamples: async (q) => {
        const s = new Date(q.startDate).getTime(), e = new Date(q.endDate).getTime();
        if (q.dataType !== "steps") return { samples: [] };
        return { samples: window.__hcs.records.filter((r) => r.s < e && r.e > s).map((r) => ({ startDate: new Date(r.s).toISOString(), value: r.n, sourceId: r.o, sourceName: r.o })) };
      },
      openHealthConnectSettings: async () => {},
    };
  }, [prio, phoneId, noRecords]);
}
