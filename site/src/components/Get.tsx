import { Dialog } from "as-one";
import { Copy } from "./Copy";

export function Get({ command, node }: { command: string; node: string }) {
  return (
    <div className="get">
      <div className="command">
        <code>
          <span aria-hidden>$ </span>
          {command}
        </code>
        <Copy text={command} aria-label="Copy install command" />
      </div>
      <Dialog.Root>
        <Dialog.Trigger weight="bare" className="how">How to install</Dialog.Trigger>
        <Dialog.Panel className="install" title="How to install Roblox Suite" actions={<Dialog.Close>Close</Dialog.Close>}>
          <ol className="steps">
            <li>
              <b>Open a terminal in your project folder.</b>
              Make sure you have a coding agent and <a href="https://nodejs.org/en/download">Node.js</a> {node} or newer installed.
            </li>
            <li>
              <b>Paste this command and hit Enter.</b>
              <div className="command">
                <code>{command}</code>
                <Copy text={command} size="small" weight="soft" aria-label="Copy install command" />
              </div>
            </li>
            <li>
              <b>Pick your skills, then your agent.</b>
              Nothing starts selected. Press Ctrl+A to pick all of them, choose your agent, and confirm.
            </li>
            <li>
              <b>Start a new session with your agent.</b>
              Then ask it to build what you need, just like normal.
            </li>
          </ol>
        </Dialog.Panel>
      </Dialog.Root>
    </div>
  );
}
