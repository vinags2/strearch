import { async_axios, sendErrorNotification } from '@/functions/Flags.js';
import { log } from '@/functions/StrearchAPI';
import { saveAccessToken, save_activities, save_activity, save_athlete } from '@/functions/StrearchAPI.js';
import { ref } from 'vue';

let athlete_url: string;
let activity_url: string;
let activities_url: string;
let saved_access_token: string;
let saved_refresh_token: string;
let client_id: string;
let client_secret: string;
let date_of_last_activity_update: number;

export const currentlyDownloading = ref('');

function saveActivityNames(activities: any) {
    let delay = 1;
    for (const activity of activities) {
        setTimeout(() => {
            currentlyDownloading.value = activity.name ?? 'Unknown';
        }, delay);
        delay += 1500;
    }
}

async function getStravaMetaData() {
    log('StravaAPI.ts:getStravaMetaData called');
    const ret = await async_axios({ url: route('dfsd'), flag: 3 });
    if (ret.error) {
        log('StravaAPI.ts:getStravaMetaData failed @ line 18');
        log('StravaAPI.ts:getStravaMetaData failed with error: ' + ret.error);
        return false;
    }
    athlete_url = ret.data.athlete_url;
    activity_url = ret.data.activity_url;
    activities_url = ret.data.activities_url;
    client_id = ret.data.client_id;
    client_secret = ret.data.client_secret;
    saved_refresh_token = ret.data.refresh_token;
    date_of_last_activity_update = ret.data.date_of_last_activity_update;
    log('StravaAPI.ts:getStravaMetaData succeeded');
    return true;
}

async function getActivitiesData(all: boolean = false) {
    log('StravaAPI.ts:getActivitiesData called with all: ' + all);
    let pageNo = 1;
    let moreData = true;
    let hasError = false;
    const per_page = 200;
    let ret: any;
    const after = all ? 1 : date_of_last_activity_update;
    do {
        let parameters = `after=${after}&per_page=${per_page}&page=${pageNo++}`;
        let full_url = createUrl({ url: activities_url, parameters: parameters });
        log('StravaAPI.ts:getActivitiesData requesting page: ' + (pageNo - 1));
        log('StravaAPI.ts:getActivitiesData requesting parameters: ' + parameters);
        ret = await async_axios({ url: full_url, flag: 10 });
        if (ret?.error) {
            log('StravaAPI.ts:getActivitiesData failed while requesting page: ' + (pageNo - 1));
            log('StravaAPI.ts:getActivitiesData failed with error: ' + ret.error);
            hasError = true;
            moreData = false;
        } else {
            moreData = ret?.data.length > 0;
            log('StravaAPI.ts:getActivitiesData received ' + ret.data.length + ' activities on page: ' + (pageNo - 1));
            if (moreData) {
                saveActivityNames(ret.data);
                const saveResult = await save_activities(ret.data);
                if (saveResult.error) {
                    log('StravaAPI.ts:getActivitiesData failed saving page: ' + (pageNo - 1));
                    log('StravaAPI.ts:getActivitiesData failed with error: ' + saveResult.error);
                    hasError = true;
                    moreData = false;
                } else {
                    log('StravaAPI.ts:getActivitiesData saved page: ' + (pageNo - 1));
                }
            }
        }
        // pageNo < 30 is there to prevent infinite loops in case Strava API does not return an end of data.
        // The implication is that if there are more than 6000 activities, the code will not work correctly.
    } while (moreData && pageNo < 30);
    const succeeded = !hasError && pageNo < 30;
    log('StravaAPI.ts:getActivitiesData completed with success: ' + succeeded);
    return succeeded;
}

async function getAthleteData() {
    log('StravaAPI.ts:getAthleteData called');
    let full_url = createUrl({ url: athlete_url });
    log('StravaAPI.ts:getAthleteData requesting url: ' + full_url);
    const ret = await async_axios({ url: full_url, flag: 1 });
    if (!ret.error) {
        const saveResult = await save_athlete(ret.data);
        if (saveResult.error) {
            log('StravaAPI.ts:getAthleteData failed saving athlete');
            return false;
        }
        log('StravaAPI.ts:getAthleteData succeeded');
        return true;
    }
    log('StravaAPI.ts:getAthleteData failed retrieving athlete');
    return false;
}

async function getAnActivity(id: number) {
    log('StravaAPI.ts:getAnActivity called with id: ' + id);
    let full_url = createUrl({ url: activity_url, id: id });
    currentlyDownloading.value = 'Activity with id:  ' + id;
    const ret = await async_axios({ url: full_url, flag: 6 });
    if (!ret.error) {
        currentlyDownloading.value = 'Activity: ' + (ret.data.name ?? 'Unknown') + ' (' + id + ')';
        const saveResult = await save_activity(ret.data);
        if (saveResult.error) {
            log('StravaAPI.ts:getAnActivity failed saving activity id: ' + id);
            return false;
        }
        log('StravaAPI.ts:getAnActivity succeeded for id: ' + id);
        return true;
    }
    log('StravaAPI.ts:getAnActivity failed retrieving activity id: ' + id);
    return false;
}

async function authoriseWithStrava() {
    log('StravaAPI.ts:authoriseWithStrava called');
    if (!(await getStravaMetaData())) {
        log('StravaAPI.ts:authoriseWithStrava - getStravaMetaData failed @ line 112');
        return false;
    } else {
        log('StravaAPI.ts:authoriseWithStrava - getStravaMetaData succeeded');
    }

    let full_url =
        'https://www.strava.com/api/v3/oauth/token?client_id=' +
        client_id +
        '&client_secret=' +
        client_secret +
        '&grant_type=refresh_token&refresh_token=' +
        saved_refresh_token;

    log(
        'StravaAPI.ts:authoriseWithStrava client id: ' +
            client_id +
            ', client secret: ' +
            client_secret +
            ', saved refresh token: ' +
            saved_refresh_token,
    );
    log('StravaAPI.ts:authoriseWithStrava using flag: 4 for async_axios');
    let ret = await async_axios({ url: full_url, flag: 4, method: 'post' });
    if (ret.error) {
        log('StravaAPI.ts:authoriseWithStrava failed refreshing access token');
        log('StravaAPI.ts:authoriseWithStrava failed with error: ' + ret.error);
        return false;
    }

    saved_access_token = ret.data.access_token;
    saved_refresh_token = ret.data.refresh_token;

    const saveResult = await saveAccessToken(saved_access_token, saved_refresh_token);
    if (saveResult.error) {
        log('StravaAPI.ts:authoriseWithStrava failed saving access token @ line 147');
        log('StravaAPI.ts:authoriseWithStrava failed saving access token with error: ' + saveResult.error);
        return false;
    }
    log('StravaAPI.ts:authoriseWithStrava succeeded');
    return true;
}

export async function getStravaData(flag: number, id: number = 0): Promise<number> {
    log('StravaAPI.ts:getStravaData called with flag: ' + flag + ', id: ' + id);
    // let error_string: string = 'athlete';
    if (!(await authoriseWithStrava())) {
        log('StravaAPI.ts:getStravaData - authoriseWithStrava failed @ line 159');
        return 0;
    }
    let API_number_of_calls = 0;
    while (++API_number_of_calls < 3) {
        log('StravaAPI.ts:getStravaData attempt: ' + API_number_of_calls + ', flag: ' + flag + ', id: ' + id);
        if (flag == 1) {
            if (await getAthleteData()) {
                log('StravaAPI.ts:getStravaData succeeded for athlete');
                return flag;
            }
        } else if (flag == 6) {
            if (await getAnActivity(id)) {
                log('StravaAPI.ts:getStravaData succeeded for activity id: ' + id);
                return flag;
            }
        } else {
            // error_string = 'activities';
            if (await getActivitiesData(flag == 23)) {
                log('StravaAPI.ts:getStravaData succeeded for activities flag: ' + flag);
                return flag;
            }
        }
    }
    log('StravaAPI.ts:getStravaData exhausted retries for flag: ' + flag + ', id: ' + id);
    sendErrorNotification(5, '0', ['Too many attempts trying to authorise with Strava']);
    return 0;
}

function createUrl({ url = '', parameters = '', id = 0 }) {
    return url + (id == 0 ? '' : '/' + id) + '?access_token=' + saved_access_token + (parameters ? '&' + parameters : '');
}
