export const cleanJson = {
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, any>) => {
    delete ret._id;
    return ret;
  },
};
