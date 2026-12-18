using System;
using Crestron.SimplSharp;
using BoardroomAV.Core.Interfaces;

namespace BoardroomAV.Program.Adapters
{
    /// <summary>
    /// Logs messages to both Crestron Text Console (4-Series Appliance)
    /// and ErrorLog.Notice (visible live inside VC-4 Web Admin -> Room -> Error Log).
    /// </summary>
    public sealed class CrestronLogger : ILogger
    {
        private const string Prefix = "[BoardroomAV]";

        public void Info(string message)
        {
            string line = $"{Prefix} [INFO] {message}";
            CrestronConsole.PrintLine(line);
            ErrorLog.Notice(line);
        }

        public void Warn(string message)
        {
            string line = $"{Prefix} [WARN] {message}";
            CrestronConsole.PrintLine(line);
            ErrorLog.Warn(line);
        }

        public void Error(string message, Exception ex = null)
        {
            string detail = ex != null ? $"{message} :: {ex}" : message;
            CrestronConsole.PrintLine($"{Prefix} [ERROR] {detail}");
            ErrorLog.Error($"{Prefix} {detail}");
        }
    }
}
