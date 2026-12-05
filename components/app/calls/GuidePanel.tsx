"use client";

import { fieldCls } from "@/components/ui/fields";
import { fillText, guideTypeFor, type CallGuide } from "@/lib/call-guide";
import { useState } from "react";
import { Chevron, Select } from "./ui";

export default function GuidePanel({ guide, stage, values, findOut, onFindOut }: {
  guide: CallGuide;
  stage?: string;
  values: Record<string, string>;
  findOut: Record<string, string>;
  onFindOut: (key: string, value: string) => void;
}) {
  const [pickedType, setPickedType] = useState("");
  const callType = guide.types.find(({ key }) => key === pickedType) ?? guideTypeFor(guide, stage);

  function filled(text: string) {
    return fillText(text, values).map((segment, index) => "text" in segment
      ? segment.text
      : <span key={index} className="font-medium underline underline-offset-2">{segment.value ?? "Not found"}</span>);
  }

  return (
    <div className="text-sm">
      <section className="px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Select aria-label="Call type" value={callType.key} onChange={(event) => setPickedType(event.target.value)}>
            {guide.types.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
          </Select>
          {guide.setBy && <span className="text-xs">Team guide, set by {guide.setBy}</span>}
        </div>
        <ol className="divide-y divide-line border-t border-line dark:divide-[#2c2c2b] dark:border-[#2c2c2b]">
          {callType.parts.map(({ key, name, text }, index) => (
            <li key={key} className="grid gap-1 py-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
              <h3 className="font-semibold">{index + 1}. {name}</h3>
              <p className="whitespace-pre-wrap break-words leading-6">{text ? filled(text) : "Not found"}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line px-4 py-3 dark:border-[#2c2c2b]">
        <h3 className="mb-2 font-semibold">Find out</h3>
        <div className="divide-y divide-line dark:divide-[#2c2c2b]">
          {guide.findOut.map((field) => {
            const id = `find-out-${field.key}`;
            const props = {
              id,
              value: findOut[field.key] ?? "",
              onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onFindOut(field.key, event.target.value),
            };
            return (
              <div key={field.key} className="grid gap-1 py-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
                <label htmlFor={id} className="self-center font-medium">{field.label}</label>
                <div className="min-w-0">
                  {field.question && <p className="mb-1.5" id={`${id}-question`}>{filled(field.question)}</p>}
                  {field.kind === "choice" ? (
                    <Select {...props} aria-describedby={field.question ? `${id}-question` : undefined}>
                      <option value="">Select an answer</option>
                      {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                    </Select>
                  ) : (
                    <input {...props} aria-describedby={field.question ? `${id}-question` : undefined} type={field.kind} className={`${fieldCls} w-full`} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-line px-4 py-3 dark:border-[#2c2c2b]">
        <h3 className="mb-2 font-semibold">Objections</h3>
        {guide.objections.map(({ id, objection, answer, proof }) => (
          <details key={id} className="group border-t border-line dark:border-[#2c2c2b]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded px-2 py-2 font-medium hover:bg-cream/60 dark:hover:bg-[#222221] [&::-webkit-details-marker]:hidden">
              <span>{filled(objection)}</span>
              <Chevron className="group-open:rotate-180" />
            </summary>
            <div className="space-y-2 px-2 pb-3 leading-6">
              <p>{answer ? filled(answer) : "Not found"}</p>
              {proof && <p><strong className="font-semibold">Proof</strong> {filled(proof)}</p>}
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
