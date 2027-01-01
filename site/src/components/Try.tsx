import { Alert, CodeBlock, Switch, Tabs, type CodeToken } from "as-one";
import { useState } from "react";
import { useCoins } from "../coins";
import { told } from "../examples";

export type Shown = { id: string; file: string; skill: string; url: string; before: CodeToken[][]; after: CodeToken[][]; mistake: string; fix: string };

/** Something you would ask for, and what then happens in your game, with the skill and without. */
export function Try({ examples }: { examples: Shown[] }) {
  // One switch for all of them: somebody who has turned it on wants to see the others that way too.
  const [skill, setSkill] = useState(false);
  const coins = useCoins() || 5;
  return (
    <Tabs.Root className="try" defaultValue={examples[0]!.id}>
      <Tabs.List aria-label="Roblox coding examples">
        {examples.map(({ id }) => (
          <Tabs.Tab key={id} value={id}>
            {told[id]!.tab}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {examples.map(({ id, file, skill: name, url, before, after, mistake, fix }) => {
        const one = told[id]!;
        const { steps, end } = (skill ? one.with : one.without)(coins);
        return (
          <Tabs.Panel key={id} value={id} className="example">
            <div className="game">
              <p className="ask">
                <span>You ask your agent</span>
                <q>{one.ask}</q>
              </p>
              <div className="use">
                <Switch checked={skill} onCheckedChange={setSkill}>
                  Use the skill
                </Switch>
              </div>
              <ol className="happens">
                {steps.map((step, i) => (
                  <li key={step} data-at={i}>{step}</li>
                ))}
              </ol>
              <Alert className="end" tone={skill ? "success" : "danger"} title={end} />
            </div>
            <div className="code">
              <CodeBlock title={file.split("/").pop()} code={skill ? after : before} />
              <p>
                <b>{skill ? "The fix" : "The problem"}</b> {skill ? fix : mistake} <span>Skill: <a href={url}>{name}</a></span>
              </p>
            </div>
          </Tabs.Panel>
        );
      })}
    </Tabs.Root>
  );
}
