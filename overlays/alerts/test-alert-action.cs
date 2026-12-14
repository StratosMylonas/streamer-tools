using System;
using System.Collections.Generic;
using System.Linq;

public class CPHInline
{
    public bool Execute()
    {
        // From the test panel the alert type comes in "alert"; from a chat command (!testalert raid) in "input0".
        string alert = Get("alert", Get("input0", "follow")).ToLower();

        var fields = new Dictionary<string, string>
        {
            { "alert", alert },
            { "user", Get("user", Get("userName", "TestUser")) },
            { "viewers", Get("viewers", "42") },
            { "amount", Get("amount", "100") },
            { "months", Get("months", "6") },
            { "recipient", Get("recipient", "LuckyViewer") },
            { "message", Get("message", "This is a test!") },
            { "tier", Get("tier", "Tier 1") },
        };

        string json = "{" + string.Join(",", fields.Select(f => "\"" + f.Key + "\":\"" + Escape(f.Value) + "\"")) + "}";
        CPH.WebsocketBroadcastJson(json);
        return true;
    }

    private string Get(string name, string fallback)
    {
        return CPH.TryGetArg(name, out object value) && value != null && value.ToString() != ""
            ? value.ToString()
            : fallback;
    }

    private static string Escape(string s)
    {
        return s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ");
    }
}
