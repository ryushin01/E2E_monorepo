import { type AppState, storeName } from "@e2e/data";
import { calculateOrderAmount, formatKRW, formatShortDate, type Order } from "@e2e/domain";
import { dataTable, StatusBadge, TableScroll } from "@e2e/ui";
import { Link } from "@tanstack/react-router";

interface Props {
  state: AppState;
  orders: readonly Order[];
  caption: string;
  /** 가로 스크롤 영역 이름(한 화면에 표가 여럿이면 서로 다르게) */
  label?: string;
}

/** 주문 표: 번호(상세 링크)·매장·영업일·상태·발주 금액·납품 금액 */
export function OrderTable({ state, orders, caption, label }: Props) {
  return (
    <TableScroll label={label ?? `${caption} 표`}>
      <table css={dataTable}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">주문</th>
            <th scope="col">매장</th>
            <th scope="col">영업일</th>
            <th scope="col">상태</th>
            <th scope="col" className="num">
              발주 금액
            </th>
            <th scope="col" className="num">
              납품 금액
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const amount = calculateOrderAmount(order, state.ingredients);
            const delivered = ["picked", "shipped", "delivered", "settled"].includes(order.status);
            return (
              <tr key={order.id}>
                <th scope="row">
                  <Link to="/orders/$orderId" params={{ orderId: order.id }}>
                    {order.id}
                  </Link>
                </th>
                <td>{storeName(state, order.storeId)}</td>
                <td>{formatShortDate(order.serviceDate)}</td>
                <td>
                  <StatusBadge status={order.status} />
                </td>
                <td className="num">{formatKRW(amount.orderedSupply)}</td>
                <td className="num">{delivered ? formatKRW(amount.deliveredSupply) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}
