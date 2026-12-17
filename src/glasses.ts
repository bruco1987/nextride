import {
  AppLocationAccuracy,
  CreateStartUpPageContainer,
  DeviceConnectType,
  EvenAppBridge,
  ImageContainerProperty,
  ImageRawDataUpdate,
  ImageRawDataUpdateResult,
  OsEventTypeList,
  RebuildPageContainer,
  StartUpPageCreateResult,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge,
  type EvenHubEvent,
} from '@evenrealities/even_hub_sdk';
import { picturePng } from './art';
import { BOTTOM, LEAVE, LIST, PICTURE, TOP, type View } from './screen';
import { within } from './within';

export type GlassesInput = 'tap' | 'next' | 'previous' | 'exit' | 'foreground';

const OPEN_TRIES = 3;
const OPEN_WAIT_MS = 3000;

type TextName = 'top' | 'list' | 'leave' | 'bottom';
const BOXES = { top: TOP, list: LIST, leave: LEAVE, bottom: BOTTOM } as const;
/** The departures first: they are what the wearer reads. */
const ORDER: TextName[] = ['list', 'top', 'leave', 'bottom'];

/** Connects to the Even app; resolves to null when running in a normal browser. */
export async function connectBridge(timeoutMs = 2500): Promise<EvenAppBridge | null> {
  const w = window as unknown as { flutter_inappwebview?: unknown };
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const bridge = await Promise.race([waitForEvenAppBridge(), timeout]);
  return bridge && w.flutter_inappwebview ? bridge : null;
}

/** Phone position through the Even app (null when not allowed or not found). */
export async function appLocation(bridge: EvenAppBridge): Promise<{ lat: number; lon: number } | null> {
  const loc = await within(bridge.getAppLocation({ accuracy: AppLocationAccuracy.Medium, timeoutMs: 6000 }), 7000, null);
  return loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude) ? { lat: loc.latitude, lon: loc.longitude } : null;
}

/** The glasses screen and the temple/ring input. Rebuilt if the glasses come back. */
export class Glasses {
  private shown: Partial<Record<TextName, string>> = {};
  private shownPicture = '';
  private pending: View | null = null;
  private latest: View | null = null;
  private sending = false;
  private pngs = new Map<string, Promise<Uint8Array>>();
  connected = true;
  /** Nothing is sent before the page exists. */
  private ready = false;

  constructor(private bridge: EvenAppBridge) {
    bridge.onDeviceStatusChanged((status) => {
      const type = status?.connectType;
      if (type === DeviceConnectType.Connected) void this.reconnected();
      else if (type === DeviceConnectType.Disconnected || type === DeviceConnectType.ConnectionFailed) this.connected = false;
    });
  }

  private layout(view: View) {
    return {
      containerTotalNum: 5,
      textObject: ORDER.map((n) => {
        const b = BOXES[n];
        return new TextContainerProperty({
          xPosition: b.x, yPosition: b.y, width: b.width, height: b.height,
          containerID: b.id, containerName: b.name,
          content: view[n] || ' ', isEventCapture: n === 'list' ? 1 : 0,
          borderWidth: 0, paddingLength: b.padding,
        });
      }),
      imageObject: [new ImageContainerProperty({
        xPosition: PICTURE.x, yPosition: PICTURE.y, width: PICTURE.width, height: PICTURE.height,
        containerID: PICTURE.id, containerName: PICTURE.name,
      })],
    };
  }

  /** Creates the page with a time limit and retries: the lens must never stay empty. */
  async open(current: () => View): Promise<void> {
    let result: StartUpPageCreateResult | null = null;
    for (let i = 0; i < OPEN_TRIES; i++) {
      const view = current();
      result = await within(this.bridge.createStartUpPageContainer(new CreateStartUpPageContainer(this.layout(view))), OPEN_WAIT_MS, null);
      if (result === StartUpPageCreateResult.success) return this.opened(view);
      await new Promise((r) => setTimeout(r, 400));
    }
    const view = current();
    if (await within(this.bridge.rebuildPageContainer(new RebuildPageContainer(this.layout(view))), OPEN_WAIT_MS, false)) return this.opened(view);
    throw new Error('glasses screen (' + String(result ?? 'timeout') + ')');
  }

  private opened(view: View) {
    for (const n of ORDER) this.shown[n] = view[n] || ' ';
    this.shownPicture = '';
    this.ready = true;
    // Views that arrived while the page was being created win over the one used to create it.
    this.show(this.latest ?? view);
  }

  private async reconnected() {
    if (this.connected) return;
    this.connected = true;
    const view = this.latest;
    if (!view) return;
    try {
      await this.bridge.rebuildPageContainer(new RebuildPageContainer(this.layout(view)));
      for (const n of ORDER) this.shown[n] = view[n] || ' ';
      this.shownPicture = '';
    } catch (err) {
      console.warn('Reconnect failed', err);
    }
    this.show(view);
  }

  private png(key: string): Promise<Uint8Array> {
    let png = this.pngs.get(key);
    if (!png) {
      png = picturePng(key);
      this.pngs.set(key, png);
      png.catch(() => this.pngs.delete(key));
      if (this.pngs.size > 40) this.pngs.delete(this.pngs.keys().next().value as string);
    }
    return png;
  }

  /** Only the latest view is sent: texts first (fast), then the drawing if it changed. */
  show(view: View) {
    this.latest = view;
    this.pending = view;
    if (!this.sending && this.connected && this.ready) void this.flush();
  }

  private async flush() {
    this.sending = true;
    while (this.pending && this.connected) {
      const view = this.pending;
      this.pending = null;
      for (const n of ORDER) {
        const content = view[n] || ' ';
        if (this.shown[n] === content) continue;
        try {
          await this.bridge.textContainerUpgrade(new TextContainerUpgrade({
            containerID: BOXES[n].id, containerName: BOXES[n].name,
            content, contentOffset: 0, contentLength: 0,
          }));
          this.shown[n] = content;
        } catch (err) {
          console.warn('Text update failed', err);
        }
      }
      if (!this.pending && view.picture !== this.shownPicture) await this.sendPicture(view.picture);
    }
    this.sending = false;
  }

  private async sendPicture(key: string) {
    try {
      const result = await this.bridge.updateImageRawData(new ImageRawDataUpdate({
        containerID: PICTURE.id, containerName: PICTURE.name, imageData: await this.png(key),
      }));
      if (result === ImageRawDataUpdateResult.success) this.shownPicture = key;
    } catch (err) {
      console.warn('Drawing failed', err);
    }
  }

  onInput(handler: (input: GlassesInput) => void): () => void {
    return this.bridge.onEvenHubEvent((event: EvenHubEvent) => {
      const source = event.textEvent ?? event.sysEvent;
      if (!source || event.sysEvent?.imuData || event.audioEvent) return;
      // CLICK_EVENT is 0 and protobuf drops zeros: a tap can arrive without eventType.
      switch (source.eventType ?? OsEventTypeList.CLICK_EVENT) {
        case OsEventTypeList.CLICK_EVENT: handler('tap'); break;
        case OsEventTypeList.SCROLL_BOTTOM_EVENT: handler('next'); break;
        case OsEventTypeList.SCROLL_TOP_EVENT: handler('previous'); break;
        case OsEventTypeList.DOUBLE_CLICK_EVENT: handler('exit'); break;
        case OsEventTypeList.FOREGROUND_ENTER_EVENT: handler('foreground'); break;
      }
    });
  }

  /** Leaves the app; 1 = the glasses ask "exit?" first (Even Hub guideline). */
  async close(): Promise<void> {
    await this.bridge.shutDownPageContainer(1);
  }
}
