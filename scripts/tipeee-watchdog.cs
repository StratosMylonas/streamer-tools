using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Threading;

// Warns when TipeeeStream is disconnected from Streamer.bot (donations would not arrive).
// Streamer.bot has no trigger for this, so the code checks its own log in the background
// every CheckSeconds, starting when Streamer.bot starts ("Streamer.bot Started" trigger).
//
// Test: Integrations -> TipeeeStream -> Disconnect, wait about a minute -> warning in chat + sound.
//       Connect again -> "back" message within CheckSeconds.
public class CPHInline
{
    // ---------- settings ----------
    private const int CheckSeconds = 30;
    private const int GraceSeconds = 60;          // short drops that reconnect by themselves are not reported
    private const int SoundRepeatMinutes = 3;     // repeat the sound while still disconnected (0 = only once)
    private const bool ChatWarning = true;
    private const bool SendAsBot = true;
    private const bool SoundWarning = true;
    private const string SoundFile = @"C:\Windows\Media\Windows Critical Stop.wav";

    // ---------- texts ({time} = when it disconnected) ----------
    private const string DownText = "⚠️ Το TipeeeStream αποσυνδέθηκε από το Streamer.bot ({time}). Τα donations δεν θα εμφανίζονται μέχρι να ξανασυνδεθεί!";
    private const string BackText = "✅ Το TipeeeStream ξανασυνδέθηκε, τα donations εμφανίζονται κανονικά.";

    private const string TimerKey = "TipeeeWatchdog.Timer";
    private const string StartLine = "INF] Streamer.bot (";
    private const string ConnectedLine = "TipeeeStream :: Connected.";
    private const string DisconnectedLine = "TipeeeStream :: Disconnected.";
    private const string AuthErrorLine = "TipeeeStream authentication error!";

    private readonly object checkLock = new object();
    private DateTime warnedFor = DateTime.MinValue;
    private DateTime lastSound = DateTime.MinValue;

    public bool Execute()
    {
        // AppDomain data survives recompiles, so running the action again never leaves two timers.
        Timer old = AppDomain.CurrentDomain.GetData(TimerKey) as Timer;
        if (old != null) old.Dispose();

        Timer timer = new Timer(_ => Check(), null, TimeSpan.FromSeconds(GraceSeconds), TimeSpan.FromSeconds(CheckSeconds));
        AppDomain.CurrentDomain.SetData(TimerKey, timer);
        CPH.LogInfo("Tipeee watchdog: started, checking every " + CheckSeconds + "s");
        return true;
    }

    private void Check()
    {
        if (!Monitor.TryEnter(checkLock)) return;
        try
        {
            DateTime since;
            bool connected;
            if (!LastState(out connected, out since)) return;

            if (connected)
            {
                if (warnedFor != DateTime.MinValue)
                {
                    warnedFor = DateTime.MinValue;
                    CPH.LogInfo("Tipeee watchdog: connection is back");
                    if (ChatWarning) CPH.SendMessage(BackText, SendAsBot);
                }
                return;
            }

            if ((DateTime.Now - since).TotalSeconds < GraceSeconds) return;

            if (warnedFor != since)
            {
                warnedFor = since;
                CPH.LogWarn("Tipeee watchdog: not connected since " + since.ToString("HH:mm:ss"));
                if (ChatWarning) CPH.SendMessage(DownText.Replace("{time}", since.ToString("HH:mm")), SendAsBot);
                Sound();
            }
            else if (SoundRepeatMinutes > 0 && (DateTime.Now - lastSound).TotalMinutes >= SoundRepeatMinutes)
            {
                Sound();
            }
        }
        catch (Exception e)
        {
            CPH.LogWarn("Tipeee watchdog: check failed: " + e.Message);
        }
        finally
        {
            Monitor.Exit(checkLock);
        }
    }

    private void Sound()
    {
        if (!SoundWarning || !File.Exists(SoundFile)) return;
        lastSound = DateTime.Now;
        CPH.PlaySound(SoundFile);
    }

    // Latest TipeeeStream state since Streamer.bot started. Looks at today's and the previous log
    // (the log file changes at midnight). No state line since startup = never connected.
    private static bool LastState(out bool connected, out DateTime since)
    {
        connected = false;
        since = DateTime.MinValue;

        string folder = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "logs");
        if (!Directory.Exists(folder)) return false;
        string[] files = Directory.GetFiles(folder, "log_*.log");
        Array.Sort(files, StringComparer.OrdinalIgnoreCase);

        for (int f = files.Length - 1; f >= 0 && f >= files.Length - 2; f--)
        {
            List<string> lines = ReadLines(files[f]);
            for (int i = lines.Count - 1; i >= 0; i--)
            {
                string line = lines[i];
                bool isUp = line.Contains(ConnectedLine);
                bool isDown = line.Contains(DisconnectedLine) || line.Contains(AuthErrorLine);
                bool isStart = line.Contains(StartLine);
                if (!isUp && !isDown && !isStart) continue;

                DateTime time;
                if (!TryTime(line, out time)) continue;
                connected = isUp;
                since = time;
                return true;
            }
        }
        return false;
    }

    private static List<string> ReadLines(string path)
    {
        List<string> lines = new List<string>();
        using (FileStream stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
        using (StreamReader reader = new StreamReader(stream))
        {
            string line;
            while ((line = reader.ReadLine()) != null) lines.Add(line);
        }
        return lines;
    }

    // "[2026-12-10 19:54:13.791 INF] ..."
    private static bool TryTime(string line, out DateTime time)
    {
        time = DateTime.MinValue;
        if (line.Length < 24 || line[0] != '[') return false;
        return DateTime.TryParseExact(line.Substring(1, 23), "yyyy-MM-dd HH:mm:ss.fff", CultureInfo.InvariantCulture, DateTimeStyles.None, out time);
    }
}
