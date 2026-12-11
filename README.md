# Pixel Bat

A little pixel bat that lives by the message box in Claude Code.

- **Claude is working:** it flaps its wings.
- **Claude is done:** it sits on its perch and blinks.
- **You have been away for two minutes:** it hangs upside down and sleeps.
- **You click it:** a menu opens with Fly, Somersault, Dance, Send love, Screech and Sleep.

It is made for the Code tab of the Claude desktop app, where it sits beside the message box, or just above it when there is no room. It also has a version for the mobile app, shown above the message box for sessions opened through Remote Control, with a Tricks button in place of the click. It draws nothing in a terminal. It needs a version of Claude Code that supports mods.

## Install

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `BatManny007/pixel-bat`, then **Add plugin**.

At the prompt of a terminal session:

```
/plugin install pixel-bat --marketplace BatManny007/pixel-bat
```

Answer `y` to add the marketplace, then choose the user scope.

From a shell:

```
claude plugin install pixel-bat --marketplace BatManny007/pixel-bat
```

## Privacy

The mod makes no network requests and reads no files. It only notices when you send a message and when a reply finishes, so it knows when to wake up.

## License

[MIT](LICENSE)
