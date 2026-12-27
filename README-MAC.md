# 🍎 Game Night on a Mac

[← Back to the start page](README.md)

Do the steps in order and don't skip any. It takes about 15 minutes, and you only do it **once**. After that you double-click an icon.

**You need:** a Mac with macOS 13.5 or newer, about 1.5 GB of free space, your Mac's password, and Wi-Fi. Only this Mac needs the game. The other players just use their phones, iPhone or Android.

> 💡 Your Mac will ask you a few questions on the way. That is normal. Every question is listed here, with what to click.

## Step 1: Install Node.js

Node.js is a free helper program. The game needs it to run.

1. Open **[nodejs.org/en/download](https://nodejs.org/en/download)**.
2. Ignore the black box with code. Below it, click the green button **macOS Installer (.pkg)**.
3. Open your **Downloads** folder and double-click the file that starts with **node**.
4. A window opens. Click through it:

| You see | You click |
|---|---|
| *Introduction* | **Continue** |
| *License* | **Continue**, then **Agree** |
| *Installation Type* | **Install** |
| *Installer is trying to install new software* | Type your Mac's password, then **Install Software** |
| *The installation was successful* | **Close** |
| *Move the installer to the Trash?* | **Move to Trash** |

## Step 2: Download the game

1. Click here: **[Download Game Night](https://github.com/LordFunk/Game-Night/archive/refs/heads/main.zip)**. The file is about 90 MB. Wait until the download is finished.
2. If your Mac asks *Do you want to allow downloads on "github.com"?*, click **Allow**.
3. Open your **Downloads** folder. Is there a **folder** called **Game-Night-main**?
   - **Yes:** good, go on to step 3.
   - **No, only a file called Game-Night-main.zip:** double-click it. Now the folder is there.

## Step 3: Install the game

You use a program called **Terminal**. It is already on every Mac. It looks scary, but you type only one word.

1. Press **Command ⌘ + Space**. Type `Terminal` and press **Return**. A window with text opens.
2. Click into that window. Type `bash` and then press the **space bar** once. Don't press Return yet!
3. Go back to your **Downloads** folder. Open **Game-Night-main**, then open **mac**. You see a file called **install.sh** (maybe only *install*).
4. **Drag** that file with the mouse **into the Terminal window** and let go. A long line of text appears behind the word *bash*.
5. Click into the Terminal window and press **Return**.

> ⚠️ Don't double-click **install.sh**. Drag it.

Now your Mac may ask some of these questions. Not every Mac asks all of them:

| Your Mac says | You click |
|---|---|
| *"Terminal" would like to access files in your **Downloads** folder* | **Allow** |
| *"Terminal" would like to access files in your **Desktop** folder* | **Allow** |
| *Do you want the application "node" to accept **incoming network connections**?* | **Allow** (very important, or the phones can't connect) |
| *"Terminal" would like to find devices on your **local network*** | **Allow** |
| *Possible malware, **Paste blocked*** | You pasted something instead of dragging it. Don't click *Paste Anyway*. Close the message and do number 2 to 5 again. |

When you see **DONE!**, two pages open in your browser. 🎉 **Finished!** You can now delete **Game-Night-main** from your Downloads folder.

## Step 4: Play

Two pages are open in your browser:

- **Host – Game Night:** here you choose the games and press the big button.
- **TV – Game Night:** this is for the big screen.

1. Connect the Mac to the TV with an **HDMI cable**. That is better than AirPlay, because with AirPlay the sound can come late.
2. Pull the tab **TV – Game Night** out of the browser window with the mouse and drag it onto the TV.
3. **Click once** anywhere on that page. Without this click there is no sound!
4. Press **Control + Command ⌘ + F** for full screen.
5. The players scan the **QR code** on the TV with their phones.

> ⚠️ **Leave the Terminal window open while you play,** and leave the Mac open too. If you close one of them, the game stops.

**You want to host with your phone?** On the Mac, open the page *Host – Game Night* and click **People**. It shows the address for your phone.

**Stop the game:** close the Terminal window. When your Mac asks *Do you want to terminate running processes?*, click **Terminate**. Everything is saved.

## ▶️ Next time

Double-click **Game Night** on your desktop. That's all.

## 🎵 Your own songs

1. Double-click **GameNightSongs** on your desktop. (It is in your home folder: **Finder**, **Go**, **Home**.)
2. Put your songs into **Music quiz**, **Reverse music quiz** or **Musical chairs**.
3. Name the songs for the two quizzes like this: `Queen - Bohemian Rhapsody.mp3`

## 🔄 Update to a new version

1. Close the Terminal window of the game.
2. Delete the old **Game-Night-main** from your Downloads folder.
3. Do step 2 and step 3 again. You don't need step 1 any more.

Your songs, players and points stay.

## 🆘 It doesn't work

| Problem | What to do |
|---|---|
| Terminal says **Node.js is missing or too old** | Do step 1, then step 3 again. |
| Terminal says **No such file or directory** or **command not found** | There was no space after `bash`, or the wrong file was dragged. Do step 3 again, slowly. |
| Terminal says **your Mac does not let the Terminal read the Downloads folder** | You clicked *Don't Allow*. Open **System Settings** → **Privacy & Security** → **Files & Folders** → **Terminal** and switch on **Downloads Folder**. Then do step 3 again. |
| Terminal says **Game Night is still running** | Close the other Terminal window of the game first. |
| The icon on the desktop is blocked: *"Game Night" Not Opened* | Click **Done** (not *Move to Trash*). Open **System Settings** → **Privacy & Security**, scroll down and click **Open Anyway**. |
| The phones can't open the game | The phones and the Mac must be in the **same Wi-Fi**. Turn off mobile data on the phone, and don't use a guest Wi-Fi. |
| It still doesn't work on the phones | Open **System Settings** → **Network** → **Firewall** → **Options**. Find **node** and choose **Allow incoming connections**. |
| No sound | Click once on the TV page. Then check that the sound goes to the TV: **System Settings** → **Sound** → **Output**. |
| The pages in the browser are closed | Double-click **Game Night** on the desktop again. It only opens the pages. |
| Text appears in Terminal and nothing happens | Wait two minutes. If it still doesn't move, close the window and do step 3 again. |

How the games work: **[the host guide](docs/HOST-GUIDE.md)**. Where it mentions *F2* or *F11*, that is only for Windows.

This guide was written without a real Mac for testing. If your Mac shows a question that is missing here, please send a picture of it.
