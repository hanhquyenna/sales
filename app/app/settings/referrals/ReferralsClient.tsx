"use client";
import { useState } from "react";
import { useToasts } from "@/components/app/Toasts";
import { CLAY_BLUE, Divider, FieldLabel } from "@/components/app/settings/controls";

export interface ReferredRow {
  id: string;
  workspaceName: string;
  ownerName: string;
  ownerEmail: string;
  joinedAt: string;
  status: "Signed up" | "Subscribed";
}

export default function ReferralsClient({
  link, grantLabel, rewardLabel, signedUp, subscribed, rewards, rows,
}: {
  link: string; grantLabel: string; rewardLabel: string; signedUp: number; subscribed: number; rewards: number; rows: ReferredRow[];
}) {
  const { push } = useToasts();
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard API can refuse in insecure contexts; fall back to a
      // temporary selection so the button still does its job.
      const ta = document.createElement("textarea");
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    push("Referral link copied", "");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight">Referrals</h1>
      <p className="mt-1 max-w-[560px] text-sm text-[#73726c] dark:text-[#a3a29b]">
        Invite your friends to use BeeBlast. Everyone who signs up through your referral link
        starts with the standard {grantLabel}-credit sign-up grant. When a workspace you
        referred takes its first paid subscription, you get {rewardLabel} credits - one
        reward per referred workspace.
      </p>

      <div className="mt-7">
        <FieldLabel>Your referral link</FieldLabel>
        <div className="mt-2 flex max-w-[560px] items-center gap-2">
          <input
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
            className="min-w-0 flex-1 rounded-lg border border-[#d9d9d6] bg-[#f7f7f5] px-3 py-2 text-sm text-[#3c3b36] outline-none dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:text-[#c9c8c2]"
          />
          <button
            type="button"
            onClick={copyLink}
            className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div className="mt-8 flex gap-8">
        <div>
          <div className="text-[26px] font-semibold leading-none">{signedUp}</div>
          <div className="mt-1.5 text-[13px] text-[#73726c] dark:text-[#a3a29b]">Signed up</div>
        </div>
        <div>
          <div className="text-[26px] font-semibold leading-none">{subscribed}</div>
          <div className="mt-1.5 text-[13px] text-[#73726c] dark:text-[#a3a29b]">Subscribed</div>
        </div>
        <div>
          <div className="text-[26px] font-semibold leading-none">{rewards}</div>
          <div className="mt-1.5 text-[13px] text-[#73726c] dark:text-[#a3a29b]">Rewards earned ({rewardLabel} credits each)</div>
        </div>
      </div>

      <div className="mt-8">
        <Divider />
        {rows.length === 0 ? (
          <p className="py-6 text-sm text-[#73726c] dark:text-[#a3a29b]">
            No one has signed up using your referral link yet.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[13px] text-[#73726c] dark:text-[#a3a29b]">
                <th className="py-2.5 pr-4 font-medium">Workspace</th>
                <th className="py-2.5 pr-4 font-medium">Owner</th>
                <th className="py-2.5 pr-4 font-medium">Joined</th>
                <th className="py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#e7e7e4] dark:border-[#2c2c2b]">
                  <td className="py-3 pr-4 font-medium">{r.workspaceName}</td>
                  <td className="py-3 pr-4">
                    {r.ownerName}
                    <span className="text-[#73726c] dark:text-[#a3a29b]"> · {r.ownerEmail}</span>
                  </td>
                  <td className="py-3 pr-4">{r.joinedAt}</td>
                  <td className="py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-medium ${
                      r.status === "Subscribed"
                        ? "bg-[#e3f2e8] text-[#0a7a44] dark:bg-[#123324] dark:text-[#4cc084]"
                        : "bg-[#f0efe9] text-[#3c3b36] dark:bg-[#2c2c2b] dark:text-[#c9c8c2]"
                    }`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
