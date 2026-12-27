import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { DeviceService } from "@/server/services/device-service";
import { endpointSchema, pushSubscriptionSchema } from "@/shared/push-schema";

const bodyOf = (request: Request) => request.json().catch(() => null);

/** POST /api/push-subscriptions (UC-18): this device gets reminders from now on, beginning with a first notification. */
export async function POST(request: Request) {
  return handle(async () => {
    const device = pushSubscriptionSchema.parse(await bodyOf(request));
    const { db, user } = await requestContext();
    await new DeviceService(db).turnOn(user.id, device);
    return null;
  }, 201);
}

/** PUT /api/push-subscriptions: this device still gets them. Said once each time that the app opens. */
export async function PUT(request: Request) {
  return handle(async () => {
    const device = pushSubscriptionSchema.parse(await bodyOf(request));
    const { db } = await requestContext();
    await new DeviceService(db).keep(device);
    return null;
  });
}

/** DELETE /api/push-subscriptions: this device gets none any more. Its address is a secret, so it is not in the URL. */
export async function DELETE(request: Request) {
  return handle(async () => {
    const { endpoint } = endpointSchema.parse(await bodyOf(request));
    const { db } = await requestContext();
    await new DeviceService(db).turnOff(endpoint);
    return null;
  });
}
