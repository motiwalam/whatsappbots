export const getTimeInEst = () => {
    const t = new Date;
    t.setMinutes(t.getMinutes() + t.getTimezoneOffset() - 240);
    return t;
}

export const getTodayInEst = () => new Date(getTimeInEst().setHours(0, 0, 0, 0));

export const subtractDays = (d1, d2) => new Date(d1).setHours(0, 0, 0, 0) - new Date(d2).setHours(0, 0, 0, 0);
export const getDaysBetween = (d1, d2) => Math.round(subtractDays(d1, d2) / 864e5);