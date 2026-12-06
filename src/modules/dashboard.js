import { getLeads }
from "./clients.js";

import { getEnrollments }
from "./students.js";

import { getEstimates }
from "./estimates.js";

import { getAcademyApplications }
from "./academy.js";

import { getWoodworkCommissions }
from "./commissions.js";

import { getReviews }
from "./reviews.js";

import { getNotifications }
from "./notifications.js";

import { getEvents }
from "./calendar.js";

import { getEquipment }
from "./equipment.js";

import { getMessages }
from "./messages.js";

import { getPayments }
from "./payments.js";

export async function loadDashboard(){

    const [

        leads,

        students,

        estimates,

        academyApplications,

        woodworkCommissions,

        reviews,

        notifications,

        events,

        equipment,

        messages,

        payments

    ] = await Promise.all([

        getLeads(),

        getEnrollments(),

        getEstimates(),

        getAcademyApplications(),

        getWoodworkCommissions(),

        getReviews(),

        getNotifications(),

        getEvents(),

        getEquipment(),

        getMessages(),

        getPayments()

    ]);

    return {

        /*
        ============================================
        COUNTS
        ============================================
        */

        leadCount:
        leads.length,

        studentCount:
        students.length,

        estimateCount:
        estimates.length,

        academyApplicationCount:
        academyApplications.length,

        commissionCount:
        woodworkCommissions.length,

        reviewCount:
        reviews.length,

        notificationCount:
        notifications.length,

        eventCount:
        events.length,

        equipmentCount:
        equipment.length,

        messageCount:
        messages.length,

        paymentCount:
        payments.length,

        /*
        ============================================
        DATASETS
        ============================================
        */

        leads,

        students,

        estimates,

        academyApplications,

        woodworkCommissions,

        reviews,

        notifications,

        events,

        equipment,

        messages,

        payments,

        /*
        ============================================
        RECENT ITEMS
        ============================================
        */

        recentLead:
        leads[0] || null,

        recentStudent:
        students[0] || null,

        recentEstimate:
        estimates[0] || null,

        recentAcademyApplication:
        academyApplications[0] || null,

        recentCommission:
        woodworkCommissions[0] || null,

        recentReview:
        reviews[0] || null,

        recentNotification:
        notifications[0] || null,

        recentEvent:
        events[0] || null,

        recentMessage:
        messages[0] || null,

        recentPayment:
        payments[0] || null

    };

}
