using System;

// Posts a Greek thank-you message in Twitch chat for follows, subs, resubs, gifted subs,
// gift bombs, raids, cheers and TipeeeStream donations, including the viewer's message.
//
// Raids also get a shoutout message with the raider's link and last game (+ Twitch's /shoutout).
//
// Test from chat with:  !test follow | sub | resub | giftsub | giftbomb | raid | cheer | donate  [amount]
//                       !test raid 50 somechannel   -> shoutout for that channel
// (the alerts and goals overlays react to the same !test command, so one command tests everything)
public class CPHInline
{
    // ---------- settings ----------
    private const int MinBits = 20;              // cheers below this are not announced
    private const int MaxViewerMessage = 300;    // longer viewer messages are cut (Twitch limit is 500 total)
    private const bool SendAsBot = true;         // true: bot account if connected, otherwise your account
    private const string TestMessage = "Αυτό είναι ένα δοκιμαστικό μήνυμα!";

    // ---------- texts ({user} {tier} {months} {recipient} {amount} {viewers}) ----------
    private const string FollowText   = "💜 Καλώς ήρθες {user}! Ευχαριστούμε για το follow!";
    private const string SubText      = "⭐ Ευχαριστούμε {user} για το Sub! Καλώς ήρθες στην οικογένεια!";
    private const string ResubText    = "⭐ {user} έκανε resub για {months} μήνες! Σε ευχαριστούμε για τη στήριξη!";
    private const string GiftSubText  = "🎁 {user} χάρισε ένα sub στον/στην {recipient}! Ευχαριστούμε πολύ!";
    private const string GiftBombText = "🎉 {user} χάρισε {amount} subs στο community! Τεράστιο ευχαριστώ!";
    private const string RaidText     = "⚔️ Raid από {user} με {viewers} άτομα! Καλώς ήρθατε όλοι!";
    private const string CheerText    = "💎 {user} έστειλε {amount} bits! Ευχαριστούμε πολύ!";
    private const string DonationText = "💰 {user} έκανε donate {amount}! Ευχαριστούμε πάρα πολύ!";
    private const string MessageText  = " 💬 «{message}»";

    // ---------- raid shoutout ({user} {game} {title} {link}) ----------
    private const bool RaidShoutout = true;           // second chat message with the raider's link + game
    private const bool TwitchShoutout = true;         // also Twitch's official /shoutout (follow button for viewers; only works while live)
    private const string ShoutoutText       = "📣 Δώστε ένα follow στον/στην {user}! Τελευταία έπαιζε {game} 🎮 👉 {link}";
    private const string ShoutoutNoGameText = "📣 Δώστε ένα follow στον/στην {user}! 👉 {link}";

    public bool Execute()
    {
        string source = (Arg("__source") + " " + Arg("triggerName")).Replace(" ", "").ToLower();
        bool isTest = source.Contains("command") && Arg("input0") != "";
        string kind = isTest ? Arg("input0").ToLower() : Kind(source);

        string user = Anonymous() ? "Ένας ανώνυμος" : Arg("user", Arg("userName", Arg("username", "Κάποιος")));
        string message = Arg("messageStripped", Arg("rawInput", Arg("message")));
        string testAmount = Arg("input1");

        if (isTest && kind != "follow" && kind != "giftsub" && kind != "giftbomb" && kind != "raid") message = TestMessage;

        string text;
        switch (kind)
        {
            case "follow":
                text = FollowText;
                message = "";
                break;
            case "sub":
                text = SubText;
                break;
            case "resub":
                text = ResubText.Replace("{months}", isTest ? Or(testAmount, "6") : Arg("cumulative", Arg("cumulativeMonths", Arg("monthsSubscribed", "?"))));
                break;
            case "giftsub":
                if (!isTest && (Bool("fromGiftBomb") || Bool("fromSubBomb"))) return true; // the gift bomb message covers these
                text = GiftSubText.Replace("{recipient}", isTest ? "LuckyViewer" : Arg("recipientUser", Arg("recipientUserName", Arg("recipient", "κάποιον"))));
                message = "";
                break;
            case "giftbomb":
                text = GiftBombText.Replace("{amount}", isTest ? Or(testAmount, "5") : Arg("gifts", Arg("total", "πολλά")));
                message = "";
                break;
            case "raid":
                text = RaidText.Replace("{viewers}", isTest ? Or(testAmount, "42") : Arg("viewers", Arg("viewerCount", "?")));
                message = "";
                break;
            case "cheer":
                string bits = isTest ? Or(testAmount, "100") : Arg("bits", "0");
                int bitsNumber;
                if (int.TryParse(bits, out bitsNumber) && bitsNumber < MinBits) return true;
                text = CheerText.Replace("{amount}", bits);
                message = WithoutCheermotes(message);
                break;
            case "donation":
            case "donate":
                text = DonationText.Replace("{amount}", isTest ? Or(testAmount, "5") + "€" : DonationAmount());
                break;
            default:
                return true;
        }

        text = text
            .Replace("{user}", user)
            .Replace("{tier}", Tier(Arg("tier", Arg("subTier", "1"))));

        message = Clean(message);
        if (message != "") text += MessageText.Replace("{message}", message);

        CPH.SendMessage(text, SendAsBot);
        if (kind == "raid" && RaidShoutout) Shoutout(isTest);
        return true;
    }

    // Test: "!test raid 50 channelname" shouts out that channel (default: the one who typed it)
    private void Shoutout(bool isTest)
    {
        string login = isTest ? Or(Arg("input2").TrimStart('@'), Arg("userName", Arg("user"))) : Arg("userName", Arg("user"));
        if (login == "") return;
        login = login.ToLower();

        string name = login, game = "", title = "";
        try
        {
            var info = CPH.TwitchGetExtendedUserInfoByLogin(login);
            if (info != null)
            {
                name = Or(info.UserName, login);
                game = info.Game ?? "";
                title = info.ChannelTitle ?? "";
            }
        }
        catch (Exception e)
        {
            CPH.LogWarn("Raid shoutout: could not get channel info for " + login + ": " + e.Message);
        }

        string text = (game != "" ? ShoutoutText : ShoutoutNoGameText)
            .Replace("{user}", name)
            .Replace("{game}", game)
            .Replace("{title}", title)
            .Replace("{link}", "https://twitch.tv/" + login);
        CPH.SendMessage(text, SendAsBot);

        if (TwitchShoutout && !isTest)
        {
            try { CPH.TwitchSendShoutoutByLogin(login); }
            catch (Exception e) { CPH.LogWarn("Raid shoutout: /shoutout failed: " + e.Message); }
        }
    }

    private static string Kind(string s)
    {
        if (s.Contains("tipeee") && s.Contains("donation")) return "donation";
        if (s.Contains("giftbomb")) return "giftbomb";
        if (s.Contains("giftsub")) return "giftsub";
        if (s.Contains("resub")) return "resub";
        if (s.Contains("sub")) return "sub";
        if (s.Contains("follow")) return "follow";
        if (s.Contains("raid")) return "raid";
        if (s.Contains("cheer")) return "cheer";
        return "";
    }

    private string DonationAmount()
    {
        string formatted = Arg("formattedAmount", Arg("formatted_amount"));
        if (formatted != "") return formatted;
        string currency = Arg("currency", "€");
        if (currency.ToUpper() == "EUR") currency = "€";
        if (currency.ToUpper() == "USD") currency = "$";
        return Arg("amount", "?") + currency;
    }

    private static string Tier(string t)
    {
        t = t.ToLower();
        if (t.Contains("prime")) return "Prime";
        if (t.Contains("3")) return "Tier 3";
        if (t.Contains("2")) return "Tier 2";
        return "Tier 1";
    }

    private static string[] Words(string s)
    {
        return (s ?? "").Split(new[] { ' ', '\t', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
    }

    // "Cheer100", "Kappa50"... = letters followed by digits
    private static bool IsCheermote(string w)
    {
        int i = 0;
        while (i < w.Length && char.IsLetter(w[i])) i++;
        if (i == 0 || i == w.Length) return false;
        for (int j = i; j < w.Length; j++)
            if (!char.IsDigit(w[j])) return false;
        return true;
    }

    private static string WithoutCheermotes(string s)
    {
        string result = "";
        foreach (string w in Words(s))
            if (!IsCheermote(w)) result += (result == "" ? "" : " ") + w;
        return result;
    }

    private static string Clean(string s)
    {
        s = string.Join(" ", Words(s)).TrimStart('/', '.');
        if (s.Length > MaxViewerMessage) s = s.Substring(0, MaxViewerMessage) + "…";
        return s;
    }

    private bool Anonymous()
    {
        return Bool("anonymous") || Bool("isAnonymous");
    }

    private bool Bool(string name)
    {
        bool b;
        return bool.TryParse(Arg(name), out b) && b;
    }

    private static string Or(string value, string fallback)
    {
        return string.IsNullOrEmpty(value) ? fallback : value;
    }

    private string Arg(string name, string fallback = "")
    {
        object value;
        if (CPH.TryGetArg(name, out value) && value != null && value.ToString() != "") return value.ToString();
        return fallback;
    }
}
