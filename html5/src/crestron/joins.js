/**
 * Exact 1:1 mirror of csharp/BoardroomAV.Core/JoinMap.cs.
 * Default IP IDs on 4-Series processor:
 *   - 0x03 : XpanelForHtml5 (Web XPanel / .ch5z hosted on processor)
 *   - 0x04 : TSW-1070 Touchpanel
 */
export const JOINS = {
  digital: {
    // System Power & Lifecycle (1-19)
    SYSTEM_POWER_ON: '1',
    SYSTEM_POWER_OFF_REQUEST: '2',
    SYSTEM_POWER_OFF_CONFIRM: '3',
    SYSTEM_POWER_OFF_CANCEL: '4',
    SYSTEM_WARMING_UP_FB: '5',
    SYSTEM_COOLING_DOWN_FB: '6',
    SYSTEM_STANDBY_FB: '7',

    // Navigation Tabs (10-14)
    NAV_PRESENTATION: '10',
    NAV_AUDIO: '11',
    NAV_ENVIRONMENT: '12',
    NAV_CAMERA: '13',
    DIAGNOSTICS_MODAL_TOGGLE: '14',

    // AV Sources & Display (20-39)
    SOURCE_HDMI1: '21',
    SOURCE_HDMI2: '22',
    SOURCE_AIRMEDIA: '23',
    SOURCE_TEAMS: '24',
    SOURCE_APPLETV: '25',
    SOURCE_HDMI3: '26',

    DISPLAY_VIDEO_MUTE: '30',
    DISPLAY_FREEZE: '31',
    DISPLAY_POWER_FB: '32',
    SOURCE_SYNC_FB: '33',
    DISPLAY_ONLINE_FB: '34',

    // Audio & Microphones (40-59)
    PROGRAM_VOL_UP: '41',
    PROGRAM_VOL_DOWN: '42',
    PROGRAM_MUTE_TOGGLE: '43',
    MIC_VOL_UP: '44',
    MIC_VOL_DOWN: '45',
    MIC_MUTE_TOGGLE: '46',
    DSP_ONLINE_FB: '47',

    // Lighting & Motorized Shades (60-79)
    LIGHT_SCENE_BRIGHT: '61',
    LIGHT_SCENE_PRESENTATION: '62',
    LIGHT_SCENE_VIDEOCALL: '63',
    LIGHT_SCENE_OFF: '64',

    SHADES_OPEN: '71',
    SHADES_STOP: '72',
    SHADES_CLOSE: '73',
    SHADES_HALF: '74',

    // PTZ Camera & Conferencing (80-99)
    CAMERA_UP: '81',
    CAMERA_DOWN: '82',
    CAMERA_LEFT: '83',
    CAMERA_RIGHT: '84',
    CAMERA_HOME: '85',
    CAMERA_ZOOM_IN: '86',
    CAMERA_ZOOM_OUT: '87',
    CAMERA_AUTO_TRACK_TOGGLE: '88',
    CAMERA_PRIVACY_TOGGLE: '89',

    CAMERA_PRESET_1: '91',
    CAMERA_PRESET_2: '92',
    CAMERA_PRESET_3: '93',
    CAMERA_PRESET_4: '94',
    CAMERA_SAVE_MODE_TOGGLE: '95',
    CAMERA_ONLINE_FB: '96',
  },

  analog: {
    POWER_TRANSITION_PROGRESS: '1',
    ACTIVE_SOURCE_INDEX: '10',
    PROGRAM_VOLUME: '20',
    MIC_VOLUME: '21',
    LIGHT_ZONE_FRONT: '30',
    LIGHT_ZONE_TABLE: '31',
    LIGHT_ZONE_PERIMETER: '32',
    SHADE_POSITION: '35',
    CAMERA_ACTIVE_PRESET: '40',
  },

  serial: {
    ROOM_NAME: '1',
    SYSTEM_STATUS_TEXT: '2',
    ACTIVE_SOURCE_NAME: '3',
    ACTIVE_SOURCE_SIGNAL_INFO: '4',
    AIRMEDIA_ADDRESS: '5',
    AIRMEDIA_PIN: '6',
    PROGRAM_VOLUME_TEXT: '10',
    MIC_VOLUME_TEXT: '11',
    ACTIVE_LIGHT_SCENE_NAME: '20',
    SHADE_STATUS_TEXT: '21',
    CAMERA_STATUS_TEXT: '30',
    PROCESSOR_INFO: '40',
    PROCESSOR_IP_ADDRESS: '41',
    PROGRAM_VERSION: '42',
    DISPLAY_INFO: '43',
    TOAST_NOTIFICATION: '44',
  },
};
