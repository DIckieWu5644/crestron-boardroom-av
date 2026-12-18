using System;
using System.Collections.Generic;
using Crestron.SimplSharpPro;
using Crestron.SimplSharpPro.DeviceSupport;
using BoardroomAV.Core.Interfaces;

namespace BoardroomAV.Program.Adapters
{
    /// <summary>
    /// Bridges one or more Crestron UI panels (XpanelForHtml5, TSW-1070, Crestron App, etc.)
    /// to the hardware-independent RoomController via BasicTriList.
    /// Automatically re-syncs all feedback whenever any panel comes online.
    /// </summary>
    public sealed class CrestronUiBridge : IUiBridge
    {
        private readonly List<BasicTriList> _panels = new List<BasicTriList>();
        private readonly ILogger _logger;
        private bool _disposed;

        public event Action<uint, bool> DigitalInputChanged;
        public event Action<uint, ushort> AnalogInputChanged;
        public event Action<uint, string> SerialInputChanged;
        public event Action<string, bool> PanelOnlineChanged;

        public CrestronUiBridge(ILogger logger)
        {
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public void RegisterPanel(BasicTriList panel, string friendlyName)
        {
            if (panel == null) throw new ArgumentNullException(nameof(panel));

            panel.Description = friendlyName;
            panel.SigChange += OnPanelSigChange;
            panel.OnlineStatusChange += OnPanelOnlineStatusChange;

            eDeviceRegistrationUnRegistrationResponse result = panel.Register();
            if (result != eDeviceRegistrationUnRegistrationResponse.Success)
            {
                _logger.Error($"Failed to register UI panel '{friendlyName}' (IPID 0x{panel.ID:X2}): {result}");
            }
            else
            {
                _logger.Info($"Registered UI panel '{friendlyName}' on IP ID 0x{panel.ID:X2} successfully.");
            }

            _panels.Add(panel);
        }

        private void OnPanelOnlineStatusChange(GenericBase currentDevice, OnlineOfflineEventArgs args)
        {
            string name = !string.IsNullOrEmpty(currentDevice.Description)
                ? currentDevice.Description
                : $"IPID 0x{currentDevice.ID:X2}";
            PanelOnlineChanged?.Invoke(name, args.DeviceOnLine);
        }

        private void OnPanelSigChange(BasicTriList currentDevice, SigEventArgs args)
        {
            try
            {
                switch (args.Sig.Type)
                {
                    case eSigType.Bool:
                        DigitalInputChanged?.Invoke(args.Sig.Number, args.Sig.BoolValue);
                        break;

                    case eSigType.UShort:
                        AnalogInputChanged?.Invoke(args.Sig.Number, args.Sig.UShortValue);
                        break;

                    case eSigType.String:
                        SerialInputChanged?.Invoke(args.Sig.Number, args.Sig.StringValue ?? string.Empty);
                        break;
                }
            }
            catch (Exception ex)
            {
                _logger.Error($"Error handling SigChange (Type={args.Sig.Type}, Join={args.Sig.Number})", ex);
            }
        }

        public void SetDigitalFeedback(uint join, bool value)
        {
            foreach (BasicTriList panel in _panels)
            {
                if (panel.Registered)
                {
                    panel.BooleanInput[join].BoolValue = value;
                }
            }
        }

        public void SetAnalogFeedback(uint join, ushort value)
        {
            foreach (BasicTriList panel in _panels)
            {
                if (panel.Registered)
                {
                    panel.UShortInput[join].UShortValue = value;
                }
            }
        }

        public void SetSerialFeedback(uint join, string value)
        {
            string safeValue = value ?? string.Empty;
            foreach (BasicTriList panel in _panels)
            {
                if (panel.Registered)
                {
                    panel.StringInput[join].StringValue = safeValue;
                }
            }
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;

            foreach (BasicTriList panel in _panels)
            {
                try
                {
                    panel.SigChange -= OnPanelSigChange;
                    panel.OnlineStatusChange -= OnPanelOnlineStatusChange;
                    if (panel.Registered)
                    {
                        panel.UnRegister();
                    }
                    panel.Dispose();
                }
                catch (Exception ex)
                {
                    _logger.Error($"Error disposing panel IPID 0x{panel.ID:X2}", ex);
                }
            }
            _panels.Clear();
        }
    }
}
